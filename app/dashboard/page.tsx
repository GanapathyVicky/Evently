import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireOrg } from "@/src/lib/auth";
import { getDashboardStats } from "@/src/services/dashboard";
import { formatDateTime } from "@/src/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { StatCard } from "@/components/stat-card";

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Overview</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Track your events and registrations at a glance.
          </p>
        </div>
        <Button render={<Link href="/dashboard/events/new" />} nativeButton={false}>
          Create new event
        </Button>
      </div>

      <Suspense fallback={<DashboardHomeSkeleton />}>
        <DashboardHomeContent />
      </Suspense>
    </div>
  );
}

function DashboardHomeSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </div>
  );
}

async function DashboardHomeContent() {
  let org;
  try {
    org = await requireOrg();
  } catch {
    redirect("/login");
  }

  const stats = await getDashboardStats(org.id);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total events" value={stats.totalEvents} hint="All events in your workspace" />
        <StatCard label="Active events" value={stats.activeEvents} hint="Published and not yet ended" />
        <StatCard label="Total registrations" value={stats.totalRegistrations} hint="Across all your events" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <EventListCard
          title="Upcoming events"
          description="Events that have not ended yet."
          emptyTitle="No upcoming events"
          emptyDescription="Create your first event to start collecting registrations."
          events={stats.upcomingEvents}
        />
        <EventListCard
          title="Past events"
          description="Events that have already ended."
          emptyTitle="No past events"
          emptyDescription="Past events will appear here after they end."
          events={stats.pastEvents}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent registrations</CardTitle>
          <CardDescription>Latest registrations across your events.</CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {stats.recentRegistrations.length === 0 ? (
            <div className="px-4 pb-4">
              <EmptyState
                title="No registrations yet"
                description="When people register for your events, they will show up here."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Participant</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Ticket</TableHead>
                  <TableHead className="pr-4">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recentRegistrations.map((reg) => (
                  <TableRow key={reg.id}>
                    <TableCell className="pl-4 font-medium">{reg.fullName}</TableCell>
                    <TableCell>{reg.event.name}</TableCell>
                    <TableCell>{reg.ticketCategory.name}</TableCell>
                    <TableCell className="pr-4 whitespace-nowrap text-muted-foreground">{formatDateTime(reg.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

type EventListItem = {
  id: string;
  name: string;
  slug: string;
  startAt: Date;
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  mode: "ONLINE" | "OFFLINE";
};

function statusVariant(status: EventListItem["status"]) {
  switch (status) {
    case "PUBLISHED":
      return "default" as const;
    case "DRAFT":
      return "secondary" as const;
    case "CLOSED":
      return "outline" as const;
    case "CANCELLED":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

function EventListCard({
  title,
  description,
  emptyTitle,
  emptyDescription,
  events,
}: {
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  events: EventListItem[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            action={<Button variant="outline" render={<Link href="/dashboard/events/new" />} nativeButton={false}>Create event</Button>}
          />
        ) : (
          <ul className="divide-y divide-border">
            {events.map((event) => (
              <li key={event.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <Link href={`/dashboard/events/${event.id}`} className="block truncate text-sm font-medium text-foreground hover:underline">
                    {event.name}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDateTime(event.startAt)} · {event.mode === "ONLINE" ? "Online" : "Offline"}
                  </p>
                </div>
                <Badge variant={statusVariant(event.status)}>{event.status.toLowerCase()}</Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
