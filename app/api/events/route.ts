import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError, ok, readJsonBody } from "@/src/lib/api";
import { createEventSchema } from "@/src/lib/validators/event";
import { createEvent, listEvents } from "@/src/services/events";

const listQuerySchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"]).optional(),
  search: z.string().trim().max(100).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const org = await requireOrg();
    const { searchParams } = new URL(request.url);
    const parsed = listQuerySchema.safeParse({
      status: searchParams.get("status") ?? undefined,
      search: searchParams.get("search")?.trim() || undefined,
    });
    if (!parsed.success) return fail("Invalid query parameters", 400);
    const events = await listEvents(org.id, { status: parsed.data.status, search: parsed.data.search });
    return ok({ events });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const org = await requireOrg();
    const parsedBody = await readJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;
    const body = parsedBody.data;
    const input = createEventSchema.parse(body);
    const event = await createEvent(org.id, input);
    return ok({ event }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
