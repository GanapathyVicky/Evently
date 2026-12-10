import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok } from "@/src/lib/api";
import { getEventStats } from "@/src/services/participants";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const stats = await getEventStats(id, org.id);
    if (!stats) return fail("Event not found", 404);
    return ok(stats);
  } catch (error) {
    return handleApiError(error);
  }
}
