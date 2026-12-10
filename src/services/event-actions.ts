import { prisma } from "@/src/lib/prisma";
import { getPublishFailureMessage } from "@/src/lib/publish-check";

async function getOwnedEvent(orgId: string, eventId: string) {
  return prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: { id: true, status: true, slug: true, registrationsClosed: true, endAt: true },
  });
}

export async function publishEvent(orgId: string, eventId: string) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: {
      id: true,
      status: true,
      slug: true,
      endAt: true,
      ticketCategories: { select: { quantity: true } },
      formFields: { select: { type: true, key: true } },
    },
  });
  if (!event) return { error: "not_found" as const };
  if (event.status === "CANCELLED") return { error: "cancelled" as const };

  const failure = getPublishFailureMessage({
    endAt: event.endAt,
    ticketCategories: event.ticketCategories,
    formFields: event.formFields,
  });
  if (failure) return { error: "validation" as const, message: failure };

  const updated = await prisma.event.update({
    where: { id: event.id },
    data: { status: "PUBLISHED", registrationsClosed: false },
    select: { id: true, status: true, slug: true, registrationsClosed: true },
  });
  return { event: updated };
}

export async function unpublishEvent(orgId: string, eventId: string) {
  const event = await getOwnedEvent(orgId, eventId);
  if (!event) return { error: "not_found" as const };
  if (event.status === "CANCELLED") return { error: "cancelled" as const };
  const updated = await prisma.event.update({
    where: { id: event.id },
    data: { status: "DRAFT" },
    select: { id: true, status: true, slug: true, registrationsClosed: true },
  });
  return { event: updated };
}

export async function closeRegistrations(orgId: string, eventId: string) {
  const event = await getOwnedEvent(orgId, eventId);
  if (!event) return { error: "not_found" as const };
  if (event.status === "CANCELLED") return { error: "cancelled" as const };
  const updated = await prisma.event.update({
    where: { id: event.id },
    data: { registrationsClosed: true },
    select: { id: true, status: true, slug: true, registrationsClosed: true },
  });
  return { event: updated };
}

export async function reopenRegistrations(orgId: string, eventId: string) {
  const event = await getOwnedEvent(orgId, eventId);
  if (!event) return { error: "not_found" as const };
  if (event.status === "CANCELLED") return { error: "cancelled" as const };
  const updated = await prisma.event.update({
    where: { id: event.id },
    data: { registrationsClosed: false, status: event.status === "CLOSED" ? "PUBLISHED" : event.status },
    select: { id: true, status: true, slug: true, registrationsClosed: true },
  });
  return { event: updated };
}

export async function cancelEvent(orgId: string, eventId: string) {
  const event = await getOwnedEvent(orgId, eventId);
  if (!event) return { error: "not_found" as const };
  const updated = await prisma.event.update({
    where: { id: event.id },
    data: { status: "CANCELLED", registrationsClosed: true },
    select: { id: true, status: true, slug: true, registrationsClosed: true },
  });
  return { event: updated };
}

export async function deleteEventForOrg(orgId: string, eventId: string) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: { id: true },
  });
  if (!event) return { error: "not_found" as const };
  await prisma.event.delete({ where: { id: event.id } });
  return { ok: true as const };
}
