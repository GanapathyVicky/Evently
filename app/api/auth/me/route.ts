import { requireOrg } from "@/src/lib/auth";
import { handleApiError, ok } from "@/src/lib/api";

export async function GET() {
  try {
    const org = await requireOrg();
    return ok({ organization: org });
  } catch (error) {
    return handleApiError(error);
  }
}
