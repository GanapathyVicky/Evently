import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok, readJsonBody } from "@/src/lib/api";
import { pageBuilderPutSchema } from "@/src/lib/validators/page-builder";
import { getEventPageForOrg, saveEventPageForOrg } from "@/src/services/page-builder";

type RouteContext = { params: Promise<{ id: string }> };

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
    const parsedBody = await readJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;
    const parsed = pageBuilderPutSchema.parse(parsedBody.data);

    const data = await saveEventPageForOrg(org.id, id, parsed);
    if (!data) return fail("Event not found", 404);
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
