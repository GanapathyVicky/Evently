import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";

type ListParams = {
  eventId: string;
  orgId: string;
  search?: string;
  ticketCategoryId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
};

function dayRange(dateStr: string, endOfDay: boolean) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  if (endOfDay) {
    d.setHours(23, 59, 59, 999);
  } else {
    d.setHours(0, 0, 0, 0);
  }
  return d;
}

export async function listParticipants({
  eventId,
  orgId,
  search,
  ticketCategoryId,
  from,
  to,
  page = 1,
  pageSize = 20,
}: ListParams) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: { id: true },
  });
  if (!event) return null;

  const where: Prisma.RegistrationWhereInput = { eventId: event.id };
  const q = search?.trim();
  if (q) {
    where.OR = [
      { fullName: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
    ];
  }
  if (ticketCategoryId) where.ticketCategoryId = ticketCategoryId;
  const fromDate = from ? dayRange(from, false) : null;
  const toDate = to ? dayRange(to, true) : null;
  if (fromDate || toDate) {
    where.createdAt = {
      ...(fromDate ? { gte: fromDate } : {}),
      ...(toDate ? { lte: toDate } : {}),
    };
  }

  const safePage = Math.max(1, Math.floor(page));
  const safeSize = Math.min(100, Math.max(1, Math.floor(pageSize)));
  const skip = (safePage - 1) * safeSize;

  const [total, items] = await Promise.all([
    prisma.registration.count({ where }),
    prisma.registration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: safeSize,
      select: {
        id: true,
        registrationCode: true,
        fullName: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        ticketCategory: { select: { id: true, name: true } },
      },
    }),
  ]);

  return {
    items,
    total,
    page: safePage,
    pageSize: safeSize,
    totalPages: Math.max(1, Math.ceil(total / safeSize)),
  };
}

export async function getParticipantForOrg(orgId: string, eventId: string, registrationId: string) {
  return prisma.registration.findFirst({
    where: { id: registrationId, eventId, event: { organizationId: orgId } },
    select: {
      id: true,
      registrationCode: true,
      fullName: true,
      email: true,
      phone: true,
      answers: true,
      status: true,
      createdAt: true,
      ticketCategory: { select: { id: true, name: true } },
    },
  });
}

export async function getEventStats(eventId: string, orgId: string) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      endAt: true,
      maxRegistrations: true,
      registrationsClosed: true,
      ticketCategories: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          name: true,
          quantity: true,
          _count: { select: { registrations: { where: { status: "CONFIRMED" } } } },
        },
      },
      formFields: { select: { key: true, type: true } },
    },
  });
  if (!event) return null;

  const categories = event.ticketCategories.map((c) => {
    const registered = c._count.registrations;
    return {
      id: c.id,
      name: c.name,
      quantity: c.quantity,
      registered,
      remaining: Math.max(c.quantity - registered, 0),
    };
  });
  const totalRegistrations = categories.reduce((sum, c) => sum + c.registered, 0);
  const remainingByCategories = categories.reduce((sum, c) => sum + c.remaining, 0);
  const overallRemaining =
    event.maxRegistrations != null
      ? Math.max(Math.min(event.maxRegistrations - totalRegistrations, remainingByCategories), 0)
      : Math.max(remainingByCategories, 0);

  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 13);

  const recent = await prisma.registration.findMany({
    where: { eventId: event.id, status: "CONFIRMED", createdAt: { gte: start } },
    select: { createdAt: true },
  });

  const dayMap = new Map<string, number>();
  for (let i = 0; i < 14; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    dayMap.set(key, 0);
  }
  for (const r of recent) {
    const key = r.createdAt.toISOString().slice(0, 10);
    if (dayMap.has(key)) dayMap.set(key, (dayMap.get(key) ?? 0) + 1);
  }
  const registrationsPerDay = Array.from(dayMap.entries()).map(([date, count]) => ({ date, count }));

  return {
    totalRegistrations,
    overallRemaining,
    maxRegistrations: event.maxRegistrations,
    status: event.status,
    registrationsClosed: event.registrationsClosed,
    endAt: event.endAt,
    eventName: event.name,
    eventSlug: event.slug,
    categories,
    formFields: event.formFields,
    registrationsPerDay,
  };
}

export async function getParticipantsForExport(params: Omit<ListParams, "page" | "pageSize">) {
  const event = await prisma.event.findFirst({
    where: { id: params.eventId, organizationId: params.orgId },
    select: { id: true, slug: true, name: true },
  });
  if (!event) return null;

  const where: Prisma.RegistrationWhereInput = { eventId: event.id };
  const q = params.search?.trim();
  if (q) {
    where.OR = [
      { fullName: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
    ];
  }
  if (params.ticketCategoryId) where.ticketCategoryId = params.ticketCategoryId;
  const fromDate = params.from ? dayRange(params.from, false) : null;
  const toDate = params.to ? dayRange(params.to, true) : null;
  if (fromDate || toDate) {
    where.createdAt = {
      ...(fromDate ? { gte: fromDate } : {}),
      ...(toDate ? { lte: toDate } : {}),
    };
  }

  const [formFields, registrations] = await Promise.all([
    prisma.formField.findMany({
      where: { eventId: event.id },
      orderBy: { position: "asc" },
      select: { key: true, label: true, type: true },
    }),
    prisma.registration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        registrationCode: true,
        fullName: true,
        email: true,
        phone: true,
        answers: true,
        createdAt: true,
        ticketCategory: { select: { name: true } },
      },
    }),
  ]);

  return { event, formFields, registrations };
}
