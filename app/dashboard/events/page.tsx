import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";

export default function EventsPage() {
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
      <EmptyState
        title="No events yet"
        description="Create your first event to start collecting registrations."
        action={<Button render={<Link href="/dashboard/events/new" />} nativeButton={false}>Create your first event</Button>}
      />
    </div>
  );
}
