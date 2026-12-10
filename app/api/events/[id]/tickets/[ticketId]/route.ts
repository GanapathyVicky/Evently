import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok, readJsonBody } from "@/src/lib/api";
import { ticketCategorySchema } from "@/src/lib/validators/tickets";
import { deleteTicketCategory, updateTicketCategory } from "@/src/services/tickets";

type RouteContext = { params: Promise<{ id: string; ticketId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id, ticketId } = await context.params;
    const parsedBody = await readJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;
    const body = parsedBody.data;
    const input = ticketCategorySchema.parse(body);
    const result = await updateTicketCategory(org.id, id, ticketId, {
      name: input.name,
      description: input.description || undefined,
      quantity: input.quantity,
    });
    if ("error" in result) {
      if (result.error === "not_found") return fail("Event not found", 404);
      if (result.error === "duplicate") return fail("Category name already exists for this event", 409, { name: ["Category name already exists for this event"] });
      if (result.error === "quantity_below_registered") {
        return fail(
          `Quantity cannot be lower than registered count (${result.registered})`,
          400,
          { quantity: [`Quantity cannot be lower than registered count (${result.registered})`] },
        );
      }
    }
    return ok({ category: result.category });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id, ticketId } = await context.params;
    const result = await deleteTicketCategory(org.id, id, ticketId);
    if ("error" in result) {
      if (result.error === "not_found") return fail("Event not found", 404);
      if (result.error === "has_registrations") {
        return fail("Cannot delete a category that has registrations", 409);
      }
    }
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}