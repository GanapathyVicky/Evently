import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok } from "@/src/lib/api";
import { getParticipantForOrg } from "@/src/services/participants";

type RouteContext = { params: Promise<{ id: string; registrationId: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const org = await requireOrg();
    const { id, registrationId } = await context.params;
    const registration = await getParticipantForOrg(org.id, id, registrationId);
    if (!registration) return fail("Participant not found", 404);
    return ok({ registration });
  } catch (error) {
    return handleApiError(error);
  }
}
