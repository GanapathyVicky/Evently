import { prisma } from "@/src/lib/prisma";

export async function getPublicEventBySlug(slug: string) {
  return prisma.event.findUnique({
    where: { slug },
    include: {
      organization: { select: { name: true, logoUrl: true } },
      pageSections: { orderBy: { position: "asc" } },
      formFields: { orderBy: { position: "asc" } },
      ticketCategories: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          quantity: true,
          _count: { select: { registrations: { where: { status: "CONFIRMED" } } } },
        },
      },
    },
  });
}

export type PublicEvent = NonNullable<Awaited<ReturnType<typeof getPublicEventBySlug>>>;