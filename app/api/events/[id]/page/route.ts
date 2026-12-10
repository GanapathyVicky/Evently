import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok } from "@/src/lib/api";
import { pageBuilderPutSchema } from "@/src/lib/validators/page-builder";
import { getEventPageForOrg, saveEventPageForOrg } from "@/src/services/page-builder";

type RouteContext = { params: Promise<{ id: string }> };

const putSchema = pageBuilderPutSchema.extend({
  bannerUrl: z.string().trim().url().nullable().optional().or(z.literal("")),
});

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const data = await getEventPageForOrg(org.id, id);
    if (!data) return fail("Event not found", 404);
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = putSchema.parse(body);

    const data = await saveEventPageForOrg(org.id, id, parsed);
    if (!data) return fail("Event not found", 404);
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}