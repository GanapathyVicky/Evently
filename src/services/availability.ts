import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

export type AvailabilityState =
  | "NOT_PUBLISHED"
  | "NOT_STARTED"
  | "OPEN"
  | "CLOSED_MANUAL"
  | "CLOSED_DATE"
  | "SOLD_OUT"
  | "CANCELLED";

export type CategoryAvailability = {
  id: string;
  name: string;
  quantity: number;
  registered: number;
  remaining: number;
};

export type EventAvailability = {
  categories: CategoryAvailability[];
  totalRegistered: number;
  maxRegistrations: number | null;
  overallRemaining: number;
  state: AvailabilityState;
};

export async function getAvailability(eventId: string, db: DbClient = prisma): Promise<EventAvailability | null> {
  const event = await db.event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      status: true,
      registrationOpensAt: true,
      registrationClosesAt: true,
      registrationsClosed: true,
      maxRegistrations: true,
      endAt: true,
      ticketCategories: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          name: true,
          quantity: true,
          _count: {
            select: {
              registrations: { where: { status: "CONFIRMED" } },
            },
          },
        },
      },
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

  const totalRegistered = categories.reduce((sum, c) => sum + c.registered, 0);
  const remainingByCategories = categories.reduce((sum, c) => sum + c.remaining, 0);
  const overallRemaining =
    event.maxRegistrations != null
      ? Math.max(Math.min(event.maxRegistrations - totalRegistered, remainingByCategories), 0)
      : Math.max(remainingByCategories, 0);

  const now = new Date();
  let state: AvailabilityState;
  if (event.status === "CANCELLED") {
    state = "CANCELLED";
  } else if (event.status !== "PUBLISHED") {
    state = "NOT_PUBLISHED";
  } else if (event.registrationsClosed) {
    state = "CLOSED_MANUAL";
  } else if (event.registrationClosesAt && now > event.registrationClosesAt) {
    state = "CLOSED_DATE";
  } else if (now > event.endAt) {
    state = "CLOSED_DATE";
  } else if (event.registrationOpensAt && now < event.registrationOpensAt) {
    state = "NOT_STARTED";
  } else if (overallRemaining <= 0) {
    state = "SOLD_OUT";
  } else {
    state = "OPEN";
  }

  return {
    categories,
    totalRegistered,
    maxRegistrations: event.maxRegistrations,
    overallRemaining,
    state,
  };
}
