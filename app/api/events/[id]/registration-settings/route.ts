import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok } from "@/src/lib/api";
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
    const body = await request.json();
    const input = registrationSettingsSchema.parse({
      registrationOpensAt: normalizeDate(body.registrationOpensAt),
      registrationClosesAt: normalizeDate(body.registrationClosesAt),
      maxRegistrations: body.maxRegistrations === "" || body.maxRegistrations === undefined ? null : body.maxRegistrations,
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