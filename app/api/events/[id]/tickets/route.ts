import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok, readJsonBody } from "@/src/lib/api";
import { ticketCategorySchema } from "@/src/lib/validators/tickets";
import { createTicketCategory, listTicketCategoriesForEvent } from "@/src/services/tickets";
import { getAvailability } from "@/src/services/availability";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const result = await listTicketCategoriesForEvent(org.id, id);
    if (!result) return fail("Event not found", 404);
    const availability = await getAvailability(id);
    return ok({ categories: result.categories, availability, event: result.event });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const parsedBody = await readJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;
    const body = parsedBody.data;
    const input = ticketCategorySchema.parse(body);
    const result = await createTicketCategory(org.id, id, {
      name: input.name,
      description: input.description || undefined,
      quantity: input.quantity,
    });
    if ("error" in result) {
      if (result.error === "not_found") return fail("Event not found", 404);
      if (result.error === "duplicate") return fail("Category name already exists for this event", 409, { name: ["Category name already exists for this event"] });
    }
    return ok({ category: result.category }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}