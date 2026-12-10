import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok, readJsonBody } from "@/src/lib/api";
import { createEventSchema } from "@/src/lib/validators/event";
import { getEventForOrg, updateEvent } from "@/src/services/events";
import { deleteEventForOrg } from "@/src/services/event-actions";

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
    const parsedBody = await readJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;
    const body = parsedBody.data;
    const input = createEventSchema.parse(body);
    const event = await updateEvent(org.id, id, input);
    if (!event) return fail("Event not found", 404);
    return ok({ event });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const result = await deleteEventForOrg(org.id, id);
    if ("error" in result) return fail("Event not found", 404);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
