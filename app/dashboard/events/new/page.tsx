import { CreateEventWizard } from "@/components/create-event-wizard";

export default function NewEventPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm font-medium text-primary">Events</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Create event</h1>
        <p className="mt-2 text-sm text-muted-foreground">Set up a new event in a few steps.</p>
      </div>
      <CreateEventWizard />
    </div>
  );
}
