import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CalendarDays, MapPin, Globe, Users } from "lucide-react";
import { requireOrg } from "@/src/lib/auth";
import { listEvents } from "@/src/services/events";
import { formatDateTime } from "@/src/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { EventsFilters } from "@/components/events-filters";

type SearchParams = Promise<{ status?: string; search?: string }>;

export default function EventsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Events</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">My Events</h1>
          <p className="mt-2 text-sm text-muted-foreground">Manage your events and registrations.</p>
        </div>
        <Button render={<Link href="/dashboard/events/new" />} nativeButton={false}>
          Create event
        </Button>
      </div>

      <Suspense fallback={<EventsListSkeleton />}>
        <EventsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function EventsListSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Skeleton className="h-9 w-full sm:max-w-xs" />
        <Skeleton className="h-9 w-full sm:w-44" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}

async function EventsList({ searchParams }: { searchParams: SearchParams }) {
  let org;
  try {
    org = await requireOrg();
  } catch {
    redirect("/login");
  }

  const params = await searchParams;
  const status = ["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"].includes(params.status ?? "")
    ? (params.status as "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED")
    : undefined;
  const search = params.search?.trim() || undefined;

  const events = await listEvents(org.id, { status, search });

  return (
    <div className="space-y-4">
      <EventsFilters currentStatus={status ?? "ALL"} currentSearch={search ?? ""} />

      {events.length === 0 ? (
        <EmptyState
          title={search || status ? "No matching events" : "No events yet"}
          description={
            search || status
              ? "Try a different search or status filter."
              : "Create your first event to start collecting registrations."
          }
          action={
            !search && !status ? (
              <Button render={<Link href="/dashboard/events/new" />} nativeButton={false}>
                Create your first event
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <Link key={event.id} href={`/dashboard/events/${event.id}`} className="group block">
              <Card className="h-full overflow-hidden transition-shadow hover:shadow-md">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                  {event.bannerUrl ? (
                    <Image
                      src={event.bannerUrl}
                      alt={`${event.name} banner`}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent">
                      <CalendarDays className="size-10 text-primary/40" />
                    </div>
                  )}
                </div>
                <CardContent className="space-y-3 pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-foreground">{event.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{event.category}</p>
                    </div>
                    <StatusBadge status={event.status} />
                  </div>

                  <div className="space-y-1.5 text-xs text-muted-foreground">
                    <p className="flex items-center gap-2">
                      <CalendarDays className="size-3.5 shrink-0" />
                      <span className="truncate">{formatDateTime(event.startAt)}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      {event.mode === "ONLINE" ? <Globe className="size-3.5 shrink-0" /> : <MapPin className="size-3.5 shrink-0" />}
                      <span>{event.mode === "ONLINE" ? "Online" : "Offline"}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Users className="size-3.5 shrink-0" />
                      <span>{event._count.registrations} registration{event._count.registrations === 1 ? "" : "s"}</span>
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED" }) {
  const variant =
    status === "PUBLISHED" ? "default" : status === "DRAFT" ? "secondary" : status === "CANCELLED" ? "destructive" : "outline";
  return <Badge variant={variant}>{status.toLowerCase()}</Badge>;
}
