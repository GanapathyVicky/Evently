import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok } from "@/src/lib/api";
import { createEventSchema } from "@/src/lib/validators/event";
import { getEventForOrg, updateEvent } from "@/src/services/events";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const event = await getEventForOrg(org.id, id);
    if (!event) return fail("Event not found", 404);
    return ok({ event });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const body = await request.json();
    const input = createEventSchema.parse(body);
    const event = await updateEvent(org.id, id, input);
    if (!event) return fail("Event not found", 404);
    return ok({ event });
  } catch (error) {
    return handleApiError(error);
  }
}