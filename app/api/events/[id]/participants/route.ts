import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok } from "@/src/lib/api";
import { listParticipants } from "@/src/services/participants";

const querySchema = z.object({
  search: z.string().trim().max(100).optional(),
  ticketCategoryId: z.string().min(1).max(100).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const sp = request.nextUrl.searchParams;
    const query = querySchema.safeParse({
      search: sp.get("search")?.trim() || undefined,
      ticketCategoryId: sp.get("ticketCategoryId") || undefined,
      from: sp.get("from") || undefined,
      to: sp.get("to") || undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    if (!query.success) return fail("Invalid query parameters", 400);
    const result = await listParticipants({ eventId: id, orgId: org.id, ...query.data });
    if (!result) return fail("Event not found", 404);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
