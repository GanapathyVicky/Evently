import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok } from "@/src/lib/api";
import { listParticipants } from "@/src/services/participants";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const sp = request.nextUrl.searchParams;
    const result = await listParticipants({
      eventId: id,
      orgId: org.id,
      search: sp.get("search") ?? undefined,
      ticketCategoryId: sp.get("ticketCategoryId") ?? undefined,
      from: sp.get("from") ?? undefined,
      to: sp.get("to") ?? undefined,
      page: sp.get("page") ? Number(sp.get("page")) : 1,
      pageSize: sp.get("pageSize") ? Number(sp.get("pageSize")) : 20,
    });
    if (!result) return fail("Event not found", 404);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
