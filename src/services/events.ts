import { customAlphabet } from "nanoid";
import slugify from "slugify";
import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import type { CreateEventInput } from "@/src/lib/validators/event";

const suffix = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 4);

function baseSlug(name: string) {
  const s = slugify(name, { lower: true, strict: true, trim: true });
  return s || "event";
}

async function uniqueSlug(name: string) {
  const base = baseSlug(name);
  const existing = await prisma.event.findUnique({ where: { slug: base }, select: { id: true } });
  if (!existing) return base;
  for (let i = 0; i < 10; i += 1) {
    const candidate = `${base}-${suffix()}`;
    const taken = await prisma.event.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!taken) return candidate;
  }
  return `${base}-${suffix()}${suffix()}`;
}

const defaultTheme = {
  template: "classic",
  primaryColor: "#0f172a",
  fontFamily: "Inter",
  heroHeadline: "",
  heroSubtitle: "",
};

const defaultSections = [
  { type: "ABOUT", title: "About", content: { body: "" }, position: 0 },
  { type: "SCHEDULE", title: "Schedule", content: { items: [] }, position: 1 },
  { type: "SPEAKERS", title: "Speakers", content: { items: [] }, position: 2 },
  { type: "FAQ", title: "FAQ", content: { items: [] }, position: 3 },
  { type: "CONTACT", title: "Contact", content: { email: "", phone: "" }, position: 4 },
] as const;

export async function createEvent(orgId: string, input: CreateEventInput) {
  const slug = await uniqueSlug(input.name);

  return prisma.$transaction(async (tx) => {
    const event = await tx.event.create({
      data: {
        organizationId: orgId,
        name: input.name,
        slug,
        description: input.description,
        category: input.category,
        startAt: new Date(input.startAt),
        endAt: new Date(input.endAt),
        mode: input.mode,
        venue: input.mode === "OFFLINE" ? input.venue || null : null,
        onlineLink: input.mode === "ONLINE" ? input.onlineLink || null : null,
        organizerName: input.organizerName,
        contactEmail: input.contactEmail,
        contactPhone: input.contactPhone,
        bannerUrl: input.bannerUrl || null,
        logoUrl: input.logoUrl || null,
        theme: defaultTheme,
        formFields: {
          create: [
            { key: "full_name", label: "Full name", type: "SHORT_TEXT", required: true, placeholder: "Your full name", position: 0 },
            { key: "email", label: "Email", type: "EMAIL", required: true, placeholder: "you@example.com", position: 1 },
            { key: "phone", label: "Phone", type: "PHONE", required: false, placeholder: "Your phone number", position: 2 },
          ],
        },
        ticketCategories: {
          create: [{ name: "General", description: "General admission", quantity: 100, position: 0 }],
        },
        pageSections: {
          create: defaultSections.map((s) => ({
            type: s.type,
            title: s.title,
            content: s.content,
            position: s.position,
            enabled: true,
          })),
        },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
      },
    });

    return event;
  });
}

export type EventListFilters = {
  status?: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  search?: string;
};

export async function listEvents(orgId: string, filters: EventListFilters) {
  const where: Prisma.EventWhereInput = { organizationId: orgId };
  if (filters.status) where.status = filters.status;
  if (filters.search) {
    where.name = { contains: filters.search, mode: "insensitive" };
  }

  return prisma.event.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
      startAt: true,
      endAt: true,
      status: true,
      mode: true,
      bannerUrl: true,
      _count: { select: { registrations: true } },
    },
  });
}

export type EventListItem = Prisma.EventGetPayload<{
  select: {
    id: true;
    name: true;
    slug: true;
    category: true;
    startAt: true;
    endAt: true;
    status: true;
    mode: true;
    bannerUrl: true;
    _count: { select: { registrations: true } };
  };
}>;

export async function getEventForOrg(orgId: string, eventId: string) {
  return prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
  });
}

export async function updateEvent(orgId: string, eventId: string, input: CreateEventInput) {
  const existing = await prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: { id: true },
  });
  if (!existing) return null;

  return prisma.event.update({
    where: { id: eventId },
    data: {
      name: input.name,
      description: input.description,
      category: input.category,
      startAt: new Date(input.startAt),
      endAt: new Date(input.endAt),
      mode: input.mode,
      venue: input.mode === "OFFLINE" ? input.venue || null : null,
      onlineLink: input.mode === "ONLINE" ? input.onlineLink || null : null,
      organizerName: input.organizerName,
      contactEmail: input.contactEmail,
      contactPhone: input.contactPhone,
      bannerUrl: input.bannerUrl || null,
      logoUrl: input.logoUrl || null,
    },
  });
}
