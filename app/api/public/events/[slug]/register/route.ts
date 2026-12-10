import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { customAlphabet } from "nanoid";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";
import { fail, ok } from "@/src/lib/api";
import { buildRegistrationSchema, type FormFieldDefinition } from "@/src/lib/validators/dynamic-form";
import { sendRegistrationConfirmation } from "@/src/lib/email";

type RouteContext = { params: Promise<{ slug: string }> };

const bodySchema = z.object({
  ticketCategoryId: z.string().min(1, "Select a ticket category"),
  values: z.record(z.string(), z.unknown()),
});

const codeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no look-alike chars (0,O,1,I,l)
const nanoid = customAlphabet(codeAlphabet, 8);

// Basic per-IP in-memory limiter. Limitation: resets on server restart and is not shared across
// serverless instances/processes; good enough for this assignment, not production-grade.
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 10;

function getClientIp(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

function checkRateLimit(ip: string) {
  const now = Date.now();
  const entry = rateLimitStore.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function slugPrefix(slug: string) {
  const clean = slug.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return (clean.slice(0, 2) || "EV").padEnd(2, "X");
}

function makeRegistrationCode(slug: string) {
  return `${slugPrefix(slug)}-${nanoid()}`;
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { slug } = await context.params;

  const ip = getClientIp(request);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return fail("Too many registration attempts. Please try again later.", 429, undefined);
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > 64 * 1024) return fail("Request body is too large", 413);
  const rawText = await request.text();
  if (new TextEncoder().encode(rawText).length > 64 * 1024) return fail("Request body is too large", 413);
  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return fail("Invalid JSON body", 400);
  }

  const parsedBody = bodySchema.safeParse(body);
  if (!parsedBody.success) {
    return fail("Validation failed", 400, parsedBody.error.flatten().fieldErrors as Record<string, string[]>);
  }

  const { ticketCategoryId, values } = parsedBody.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // (1) Lock the event row to serialize registration checks/inserts for this event.
      const locked = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        SELECT id FROM "Event" WHERE slug = ${slug} FOR UPDATE
      `);
      if (locked.length === 0) {
        return { error: { status: 404 as const, message: "Event not found" } };
      }
      const eventId = locked[0].id;

      // (2) Load event + form fields + category confirmed counts in one query.
      const event = await tx.event.findUnique({
        where: { id: eventId },
        include: {
          formFields: { orderBy: { position: "asc" } },
          ticketCategories: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              name: true,
              quantity: true,
              _count: { select: { registrations: { where: { status: "CONFIRMED" } } } },
            },
          },
        },
      });
      if (!event || event.takenDown || event.status === "DRAFT") {
        return { error: { status: 404 as const, message: "Event not found" } };
      }

      const categories = event.ticketCategories.map((c) => {
        const registered = c._count.registrations;
        return { id: c.id, name: c.name, quantity: c.quantity, registered, remaining: Math.max(c.quantity - registered, 0) };
      });
      const totalRegistered = categories.reduce((sum, c) => sum + c.registered, 0);
      const remainingByCategories = categories.reduce((sum, c) => sum + c.remaining, 0);
      const overallRemaining = event.maxRegistrations != null
        ? Math.max(Math.min(event.maxRegistrations - totalRegistered, remainingByCategories), 0)
        : Math.max(remainingByCategories, 0);

      // (3) Availability/state check using the locked row's data.
      const now = new Date();
      let stateMessage: string | null = null;
      if (event.status === "CANCELLED") stateMessage = "This event was cancelled.";
      else if (event.status !== "PUBLISHED") stateMessage = "Registration is not available for this event.";
      else if (event.registrationsClosed) stateMessage = "Registration is closed by the organizer.";
      else if (event.registrationClosesAt && now > event.registrationClosesAt) stateMessage = "Registration is closed.";
      else if (now > event.endAt) stateMessage = "Registration is closed.";
      else if (event.registrationOpensAt && now < event.registrationOpensAt) stateMessage = "Registration has not opened yet.";
      else if (overallRemaining <= 0 || (event.maxRegistrations != null && totalRegistered >= event.maxRegistrations)) stateMessage = "This event is sold out.";
      if (stateMessage) {
        return { error: { status: 400 as const, message: stateMessage } };
      }

      // (4) Category belongs to event and has seats.
      const category = categories.find((c) => c.id === ticketCategoryId);
      if (!category) {
        return { error: { status: 400 as const, message: "Selected ticket category is invalid." } };
      }
      if (category.remaining <= 0) {
        return { error: { status: 400 as const, message: "The selected ticket category is sold out." } };
      }

      // (5) Validate values against dynamic form schema.
      const fields: FormFieldDefinition[] = event.formFields.map((f) => ({
        key: f.key,
        label: f.label,
        type: f.type,
        required: f.required,
        placeholder: f.placeholder,
        options: Array.isArray(f.options) ? (f.options as string[]) : null,
        validation: (f.validation as FormFieldDefinition["validation"]) ?? null,
      }));
      const schema = buildRegistrationSchema(fields);
      const parsedValues = schema.safeParse(values);
      if (!parsedValues.success) {
        return {
          error: {
            status: 400 as const,
            message: "Please fix the highlighted fields.",
            fields: parsedValues.error.flatten().fieldErrors as Record<string, string[]>,
          },
        };
      }

      // Keep only known keys (drop unknown keys).
      const allowedKeys = new Set(fields.map((f) => f.key));
      const answers: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(parsedValues.data)) {
        if (allowedKeys.has(key)) answers[key] = value;
      }

      const fullName = String(answers.full_name ?? "").trim();
      const email = String(answers.email ?? "").trim().toLowerCase();
      const phoneRaw = answers.phone;
      const phone = typeof phoneRaw === "string" && phoneRaw.trim() ? phoneRaw.trim() : null;

      if (!fullName || !email) {
        return { error: { status: 400 as const, message: "Full name and email are required." } };
      }

      // (6+7+8) Save registration. Unique (eventId,email) and registrationCode are enforced by DB.
      // Retry only when registrationCode collides; email conflicts return a friendly 409.
      let registration: { registrationCode: string; fullName: string; email: string; ticketCategory: { name: string } } | null = null;
      for (let i = 0; i < 5; i++) {
        const registrationCode = makeRegistrationCode(event.slug);
        try {
          registration = await tx.registration.create({
            data: {
              eventId: event.id,
              ticketCategoryId: category.id,
              registrationCode,
              fullName,
              email,
              phone,
              answers: answers as Prisma.InputJsonValue,
              status: "CONFIRMED",
            },
            select: {
              registrationCode: true,
              fullName: true,
              email: true,
              ticketCategory: { select: { name: true } },
            },
          });
          break;
        } catch (err) {
          if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
            const target = Array.isArray(err.meta?.target) ? (err.meta?.target as string[]) : [];
            if (target.includes("registrationCode")) continue;
            return { error: { status: 409 as const, message: "This email is already registered for this event." } };
          }
          throw err;
        }
      }
      if (!registration) {
        return { error: { status: 500 as const, message: "Could not generate a registration ID. Please try again." } };
      }

      const venueLabel = event.mode === "ONLINE"
        ? (event.onlineLink ? `Online (${event.onlineLink})` : "Online")
        : (event.venue || "Venue to be announced");

      return {
        data: {
          code: registration.registrationCode,
          emailPayload: {
            to: registration.email,
            fullName: registration.fullName,
            eventName: event.name,
            startAt: event.startAt,
            endAt: event.endAt,
            venueLabel,
            registrationCode: registration.registrationCode,
            ticketCategory: registration.ticketCategory.name,
          },
        },
      };
    }, { maxWait: 10000, timeout: 15000 });

    if ("error" in result) {
      const err = result.error as { status: 400 | 404 | 409 | 500; message: string; fields?: Record<string, string[]> };
      return fail(err.message, err.status, err.fields);
    }

    // Send confirmation email after commit. Awaited (serverless can stop after response),
    // but failures are logged and do not fail the registration.
    try {
      await sendRegistrationConfirmation(result.data.emailPayload);
    } catch (emailError) {
      console.error("[registration] confirmation email failed", {
        slug,
        code: result.data.code,
        error: emailError instanceof Error ? emailError.message : String(emailError),
      });
    }

    return ok({ code: result.data.code }, 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = Array.isArray(error.meta?.target) ? (error.meta?.target as string[]) : [];
      if (target.includes("registrationCode")) {
        return fail("Could not generate a registration ID. Please try again.", 500);
      }
      return fail("This email is already registered for this event.", 409);
    }
    console.error("[registration] failed", error);
    return fail("Could not complete registration. Please try again.", 500);
  }
}