import { prisma } from "@/src/lib/prisma";

export async function getDashboardStats(orgId: string) {
  const now = new Date();

  const [
    totalEvents,
    activeEvents,
    totalRegistrations,
    upcomingEvents,
    pastEvents,
    recentRegistrations,
  ] = await Promise.all([
    prisma.event.count({
      where: { organizationId: orgId },
    }),
    prisma.event.count({
      where: {
        organizationId: orgId,
        status: "PUBLISHED",
        endAt: { gt: now },
      },
    }),
    prisma.registration.count({
      where: { event: { organizationId: orgId }, status: "CONFIRMED" },
    }),
    prisma.event.findMany({
      where: {
        organizationId: orgId,
        endAt: { gt: now },
      },
      orderBy: { startAt: "asc" },
      take: 5,
      select: {
        id: true,
        name: true,
        slug: true,
        startAt: true,
        endAt: true,
        status: true,
        mode: true,
      },
    }),
    prisma.event.findMany({
      where: {
        organizationId: orgId,
        endAt: { lte: now },
      },
      orderBy: { endAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        slug: true,
        startAt: true,
        endAt: true,
        status: true,
        mode: true,
      },
    }),
    prisma.registration.findMany({
      where: { event: { organizationId: orgId }, status: "CONFIRMED" },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        fullName: true,
        createdAt: true,
        event: { select: { name: true } },
        ticketCategory: { select: { name: true } },
      },
    }),
  ]);

  return {
    totalEvents,
    activeEvents,
    totalRegistrations,
    upcomingEvents,
    pastEvents,
    recentRegistrations,
  };
}

export type DashboardStats = Awaited<ReturnType<typeof getDashboardStats>>;
