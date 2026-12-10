import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok } from "@/src/lib/api";
import { reopenRegistrations } from "@/src/services/event-actions";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const result = await reopenRegistrations(org.id, id);
    if ("error" in result) {
      if (result.error === "not_found") return fail("Event not found", 404);
      if (result.error === "cancelled") return fail("Cancelled events cannot be changed.", 409);
      if (result.error === "validation") return fail("message" in result ? (result as { message: string }).message : "Event is not ready to publish.", 400);
      return fail("Unable to update event.", 400);
    }
    return ok({ event: result.event });
  } catch (error) {
    return handleApiError(error);
  }
}
