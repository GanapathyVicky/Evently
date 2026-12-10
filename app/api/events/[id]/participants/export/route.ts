import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOrg } from "@/src/lib/auth";
import { fail, handleApiError } from "@/src/lib/api";
import { getParticipantsForExport } from "@/src/services/participants";
import { formatDateTime } from "@/src/lib/format";

const querySchema = z.object({
  search: z.string().trim().max(100).optional(),
  ticketCategoryId: z.string().min(1).max(100).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

function neutralizeFormula(value: string) {
  if (/^[=+\-@]/.test(value)) return "'" + value;
  // also guard tab/CR-prefixed formulas
  if (/^[\t\r]/.test(value) && /[=+\-@]/.test(value.trimStart())) return "'" + value;
  return value;
}

function csvCell(value: unknown) {
  if (value === null || value === undefined) return "";
  let str = "";
  if (Array.isArray(value)) str = value.map((v) => String(v ?? "")).join("; ");
  else if (value instanceof Date) str = formatDateTime(value);
  else if (typeof value === "object") str = JSON.stringify(value);
  else str = String(value);
  str = neutralizeFormula(str);
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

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
    });
    if (!query.success) return fail("Invalid query parameters", 400);
    const result = await getParticipantsForExport({ eventId: id, orgId: org.id, ...query.data });
    if (!result) return fail("Event not found", 404);

    const { event, formFields, registrations } = result;
    const headers = [
      "Registration ID",
      "Name",
      "Email",
      "Phone",
      "Ticket Category",
      "Registered At (IST)",
      ...formFields.map((f) => f.label),
    ];

    const rows = registrations.map((r) => {
      const answers = (r.answers && typeof r.answers === "object" && !Array.isArray(r.answers))
        ? (r.answers as Record<string, unknown>)
        : {};
      return [
        r.registrationCode,
        r.fullName,
        r.email,
        r.phone ?? "",
        r.ticketCategory.name,
        formatDateTime(r.createdAt),
        ...formFields.map((f) => answers[f.key]),
      ];
    });

    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const bom = "\uFEFF";

    return new Response(bom + csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${event.slug}-participants.csv"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
