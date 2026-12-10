"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EventOverview } from "@/components/event-overview";
import { EventParticipants } from "@/components/event-participants";
import { EventFormBuilder } from "@/components/event-form-builder";
import { PageBuilder } from "@/components/page-builder";
import { EventTickets } from "@/components/event-tickets";
import { EventActions } from "@/components/event-actions";
import { EventDetailsEditor } from "@/components/event-details-editor";
import { formatDateTime } from "@/src/lib/format";

type EventSummary = {
  id: string;
  name: string;
  status: string;
  startAt: string;
  endAt: string;
  mode: "ONLINE" | "OFFLINE";
  venue: string | null;
};

const tabs = ["overview", "participants", "details", "form", "page", "tickets"] as const;
type Tab = (typeof tabs)[number];

export function EventWorkspace({ event }: { event: EventSummary }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams.get("tab");
  const tab: Tab = tabs.includes((current as Tab) ?? "overview") ? (current as Tab) : "overview";
  const [refreshKey, setRefreshKey] = useState(0);

  function onTabChange(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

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

      <Tabs value={tab} onValueChange={onTabChange} className="min-w-0">
        <TabsList className="h-auto w-full max-w-full justify-start overflow-x-auto overflow-y-hidden p-1 [scrollbar-width:thin]">
          <TabsTrigger value="overview" className="min-h-9 flex-none">Overview</TabsTrigger>
          <TabsTrigger value="participants" className="min-h-9 flex-none">Participants</TabsTrigger>
          <TabsTrigger value="details" className="min-h-9 flex-none">Details</TabsTrigger>
          <TabsTrigger value="form" className="min-h-9 flex-none">Registration Form</TabsTrigger>
          <TabsTrigger value="page" className="min-h-9 flex-none">Page Builder</TabsTrigger>
          <TabsTrigger value="tickets" className="min-h-9 flex-none">Tickets</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="space-y-6 pt-4">
          <EventActions eventId={event.id} onChanged={() => { setRefreshKey((k) => k + 1); router.refresh(); }} />
          <EventOverview eventId={event.id} key={refreshKey} />
        </TabsContent>
        <TabsContent value="participants" className="pt-4">
          <EventParticipants eventId={event.id} />
        </TabsContent>
        <TabsContent value="details" className="pt-4">
          <EventDetailsEditor eventId={event.id} onSaved={() => router.refresh()} />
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
