import { NextRequest } from "next/server";
import { requireOrg } from "@/src/lib/auth";
import { handleApiError, ok } from "@/src/lib/api";
import { createEventSchema } from "@/src/lib/validators/event";
import { createEvent, listEvents } from "@/src/services/events";

export async function GET(request: NextRequest) {
  try {
    const org = await requireOrg();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim() || undefined;

    const allowed = ["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"] as const;
    const statusFilter =
      status && (allowed as readonly string[]).includes(status)
        ? (status as (typeof allowed)[number])
        : undefined;

    const events = await listEvents(org.id, { status: statusFilter, search });
    return ok({ events });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const org = await requireOrg();
    const body = await request.json();
    const input = createEventSchema.parse(body);
    const event = await createEvent(org.id, input);
    return ok({ event }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
