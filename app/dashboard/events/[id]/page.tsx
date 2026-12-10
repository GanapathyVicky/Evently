import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireOrg } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EventTickets } from "@/components/event-tickets";
import { EventFormBuilder } from "@/components/event-form-builder";
import { PageBuilder } from "@/components/page-builder";
import { formatDateTime } from "@/src/lib/format";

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
      onlineLink: true,
    },
  });

  if (!event) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Event</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{event.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {formatDateTime(event.startAt)} to {formatDateTime(event.endAt)} · {event.mode === "ONLINE" ? "Online" : event.venue || "Offline"}
          </p>
        </div>
        <Badge variant={event.status === "PUBLISHED" ? "default" : event.status === "CANCELLED" ? "destructive" : "secondary"}>
          {event.status.toLowerCase()}
        </Badge>
      </div>

      <Tabs defaultValue="form">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="form">Registration Form</TabsTrigger>
          <TabsTrigger value="page">Page Builder</TabsTrigger>
          <TabsTrigger value="tickets">Tickets</TabsTrigger>
          <TabsTrigger value="overview">Overview</TabsTrigger>
        </TabsList>
        <TabsContent value="form" className="pt-4">
          <EventFormBuilder eventId={event.id} />
        </TabsContent>
        <TabsContent value="page" className="pt-4">
          <PageBuilder eventId={event.id} />
        </TabsContent>
        <TabsContent value="tickets" className="pt-4">
          <EventTickets eventId={event.id} />
        </TabsContent>
        <TabsContent value="overview" className="pt-4">
          <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
            <p><span className="font-medium text-foreground">Mode:</span> {event.mode === "ONLINE" ? "Online" : "Offline"}</p>
            <p className="mt-2"><span className="font-medium text-foreground">Location:</span> {event.mode === "ONLINE" ? event.onlineLink || "—" : event.venue || "—"}</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}