import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok, readJsonBody } from "@/src/lib/api";
import { registrationSettingsSchema } from "@/src/lib/validators/tickets";
import { updateRegistrationSettings } from "@/src/services/tickets";

type RouteContext = { params: Promise<{ id: string }> };

function normalizeDate(value: string | null | undefined) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  return value;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const parsedBody = await readJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;
    const raw = (parsedBody.data && typeof parsedBody.data === "object" && !Array.isArray(parsedBody.data))
      ? (parsedBody.data as Record<string, unknown>)
      : {};
    const input = registrationSettingsSchema.parse({
      registrationOpensAt: normalizeDate(typeof raw.registrationOpensAt === "string" || raw.registrationOpensAt === null ? raw.registrationOpensAt : undefined),
      registrationClosesAt: normalizeDate(typeof raw.registrationClosesAt === "string" || raw.registrationClosesAt === null ? raw.registrationClosesAt : undefined),
      maxRegistrations: raw.maxRegistrations === "" || raw.maxRegistrations === undefined || raw.maxRegistrations === null ? null : raw.maxRegistrations,
    });

    const result = await updateRegistrationSettings(org.id, id, {
      registrationOpensAt: input.registrationOpensAt ?? null,
      registrationClosesAt: input.registrationClosesAt ?? null,
      maxRegistrations: input.maxRegistrations ?? null,
    });

    if ("error" in result) {
      if (result.error === "not_found") return fail("Event not found", 404);
      if (result.error === "invalid_window") return fail("Registration opens time must be before closes time", 400, { registrationOpensAt: ["Must be before registration closes time"] });
      if (result.error === "closes_after_end") return fail("Registration close time must be before the event ends", 400, { registrationClosesAt: ["Must be before the event ends"] });
    }

    return ok({ settings: result.settings, warning: result.warning });
  } catch (error) {
    return handleApiError(error);
  }
}