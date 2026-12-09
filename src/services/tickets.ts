import { prisma } from "@/src/lib/prisma";

export async function getOwnedEvent(orgId: string, eventId: string) {
  return prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      startAt: true,
      endAt: true,
      registrationOpensAt: true,
      registrationClosesAt: true,
      maxRegistrations: true,
      registrationsClosed: true,
    },
  });
}

export async function listTicketCategoriesForEvent(orgId: string, eventId: string) {
  const event = await getOwnedEvent(orgId, eventId);
  if (!event) return null;
  const categories = await prisma.ticketCategory.findMany({
    where: { eventId: event.id },
    orderBy: { position: "asc" },
    include: {
      _count: { select: { registrations: { where: { status: "CONFIRMED" } } } },
    },
  });
  return { event, categories };
}

export async function createTicketCategory(
  orgId: string,
  eventId: string,
  data: { name: string; description?: string; quantity: number },
) {
  const event = await getOwnedEvent(orgId, eventId);
  if (!event) return { error: "not_found" as const };

  const duplicate = await prisma.ticketCategory.findFirst({
    where: { eventId: event.id, name: { equals: data.name, mode: "insensitive" } },
    select: { id: true },
  });
  if (duplicate) return { error: "duplicate" as const };

  const last = await prisma.ticketCategory.findFirst({
    where: { eventId: event.id },
    orderBy: { position: "desc" },
    select: { position: true },
  });

  const category = await prisma.ticketCategory.create({
    data: {
      eventId: event.id,
      name: data.name,
      description: data.description || null,
      quantity: data.quantity,
      position: (last?.position ?? -1) + 1,
    },
  });
  return { category };
}

export async function updateTicketCategory(
  orgId: string,
  eventId: string,
  ticketId: string,
  data: { name: string; description?: string; quantity: number },
) {
  const event = await getOwnedEvent(orgId, eventId);
  if (!event) return { error: "not_found" as const };

  const existing = await prisma.ticketCategory.findFirst({
    where: { id: ticketId, eventId: event.id },
    include: { _count: { select: { registrations: { where: { status: "CONFIRMED" } } } } },
  });
  if (!existing) return { error: "not_found" as const };

  const duplicate = await prisma.ticketCategory.findFirst({
    where: {
      eventId: event.id,
      id: { not: ticketId },
      name: { equals: data.name, mode: "insensitive" },
    },
    select: { id: true },
  });
  if (duplicate) return { error: "duplicate" as const };

  const registered = existing._count.registrations;
  if (data.quantity < registered) {
    return { error: "quantity_below_registered" as const, registered };
  }

  const category = await prisma.ticketCategory.update({
    where: { id: ticketId },
    data: {
      name: data.name,
      description: data.description || null,
      quantity: data.quantity,
    },
  });
  return { category };
}

export async function deleteTicketCategory(orgId: string, eventId: string, ticketId: string) {
  const event = await getOwnedEvent(orgId, eventId);
  if (!event) return { error: "not_found" as const };

  const existing = await prisma.ticketCategory.findFirst({
    where: { id: ticketId, eventId: event.id },
    include: { _count: { select: { registrations: { where: { status: "CONFIRMED" } } } } },
  });
  if (!existing) return { error: "not_found" as const };

  if (existing._count.registrations > 0) {
    return { error: "has_registrations" as const, registered: existing._count.registrations };
  }

  await prisma.ticketCategory.delete({ where: { id: ticketId } });
  return { ok: true as const };
}

export async function updateRegistrationSettings(
  orgId: string,
  eventId: string,
  data: { registrationOpensAt: string | null; registrationClosesAt: string | null; maxRegistrations: number | null },
) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: { id: true, endAt: true },
  });
  if (!event) return { error: "not_found" as const };

  const opensAt = data.registrationOpensAt ? new Date(data.registrationOpensAt) : null;
  const closesAt = data.registrationClosesAt ? new Date(data.registrationClosesAt) : null;

  if (opensAt && closesAt && opensAt >= closesAt) {
    return { error: "invalid_window" as const };
  }
  if (closesAt && closesAt > event.endAt) {
    return { error: "closes_after_end" as const };
  }

  const updated = await prisma.event.update({
    where: { id: event.id },
    data: {
      registrationOpensAt: opensAt,
      registrationClosesAt: closesAt,
      maxRegistrations: data.maxRegistrations,
    },
    select: {
      id: true,
      registrationOpensAt: true,
      registrationClosesAt: true,
      maxRegistrations: true,
    },
  });

  const sum = await prisma.ticketCategory.aggregate({
    where: { eventId: event.id },
    _sum: { quantity: true },
  });
  const totalQuantity = sum._sum.quantity ?? 0;
  const warning =
    data.maxRegistrations != null && totalQuantity > data.maxRegistrations
      ? `Total ticket quantity (${totalQuantity}) is greater than the max registrations limit (${data.maxRegistrations}).`
      : null;

  return { settings: updated, warning };
}
