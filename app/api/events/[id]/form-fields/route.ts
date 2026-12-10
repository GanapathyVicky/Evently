import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok, readJsonBody } from "@/src/lib/api";
import { formFieldsPutSchema } from "@/src/lib/validators/dynamic-form";
import { getFormFieldsForOrg, replaceFormFieldsForOrg, validateFormFieldRules, normalizeFieldInput } from "@/src/services/form-fields";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const fields = await getFormFieldsForOrg(org.id, id);
    if (!fields) return fail("Event not found", 404);
    return ok({ fields });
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
    const body = parsedBody.data;
    const parsed = formFieldsPutSchema.parse(body);
    const normalized = parsed.fields.map((f, i) => normalizeFieldInput(f, i));
    const validation = validateFormFieldRules(normalized);
    if (!validation.ok) {
      return fail("Validation failed", 400, validation.errors);
    }

    const result = await replaceFormFieldsForOrg(org.id, id, normalized);
    if (!result) return fail("Event not found", 404);
    if ("error" in result) {
      return fail("Validation failed", 400, result.error);
    }
    return ok({ fields: result });
  } catch (error) {
    return handleApiError(error);
  }
}