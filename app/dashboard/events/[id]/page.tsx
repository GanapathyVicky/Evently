import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireOrg } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { Skeleton } from "@/components/ui/skeleton";
import { EventWorkspace } from "@/components/event-workspace";

type PageProps = { params: Promise<{ id: string }> };

export default function EventDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<EventDetailSkeleton />}>
      <EventDetailContent params={params} />
    </Suspense>
  );
}

function EventDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

async function EventDetailContent({ params }: PageProps) {
  let org;
  try {
    org = await requireOrg();
  } catch {
    redirect("/login");
  }

  const { id } = await params;
  const event = await prisma.event.findFirst({
    where: { id, organizationId: org.id },
    select: {
      id: true,
      name: true,
      status: true,
      startAt: true,
      endAt: true,
      mode: true,
      venue: true,
    },
  });

  if (!event) notFound();

  return (
    <EventWorkspace
      event={{
        ...event,
        startAt: event.startAt.toISOString(),
        endAt: event.endAt.toISOString(),
      }}
    />
  );
}
