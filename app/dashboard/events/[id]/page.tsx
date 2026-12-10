import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireOrg } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { EventTickets } from "@/components/event-tickets";
import { EventFormBuilder } from "@/components/event-form-builder";
import { PageBuilder } from "@/components/page-builder";
import { EventOverview } from "@/components/event-overview";
import { EventParticipants } from "@/components/event-participants";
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
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<Link href="/dashboard" />}>Dashboard</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbLink render={<Link href="/dashboard/events" />}>Events</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage className="truncate max-w-[220px] sm:max-w-none">{event.name}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-primary">Event</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl break-words">{event.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {formatDateTime(event.startAt)} to {formatDateTime(event.endAt)} ? {event.mode === "ONLINE" ? "Online" : event.venue || "Offline"}
          </p>
        </div>
        <Badge variant={event.status === "PUBLISHED" ? "default" : event.status === "CANCELLED" ? "destructive" : "secondary"}>
          {event.status.toLowerCase()}
        </Badge>
      </div>

      <Tabs defaultValue="overview" className="min-w-0">
        <TabsList className="h-auto w-full max-w-full justify-start overflow-x-auto overflow-y-hidden p-1 [scrollbar-width:thin]">
          <TabsTrigger value="overview" className="min-h-9 flex-none">Overview</TabsTrigger>
          <TabsTrigger value="participants" className="min-h-9 flex-none">Participants</TabsTrigger>
          <TabsTrigger value="form" className="min-h-9 flex-none">Registration Form</TabsTrigger>
          <TabsTrigger value="page" className="min-h-9 flex-none">Page Builder</TabsTrigger>
          <TabsTrigger value="tickets" className="min-h-9 flex-none">Tickets</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="pt-4">
          <EventOverview eventId={event.id} />
        </TabsContent>
        <TabsContent value="participants" className="pt-4">
          <EventParticipants eventId={event.id} />
        </TabsContent>
        <TabsContent value="form" className="pt-4">
          <EventFormBuilder eventId={event.id} />
        </TabsContent>
        <TabsContent value="page" className="pt-4">
          <PageBuilder eventId={event.id} />
        </TabsContent>
        <TabsContent value="tickets" className="pt-4">
          <EventTickets eventId={event.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
