import type { EventAvailability } from "@/src/services/availability";

const STATE_COPY: Record<EventAvailability["state"], { title: string; tone: string }> = {
  NOT_PUBLISHED: { title: "This event is not published yet.", tone: "border-border bg-muted/40 text-muted-foreground" },
  NOT_STARTED: { title: "Registration has not opened yet.", tone: "border-amber-200 bg-amber-50 text-amber-900" },
  OPEN: { title: "Registration is open.", tone: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  CLOSED_MANUAL: { title: "Registration is closed by the organizer.", tone: "border-border bg-muted/40 text-muted-foreground" },
  CLOSED_DATE: { title: "Registration is closed.", tone: "border-border bg-muted/40 text-muted-foreground" },
  SOLD_OUT: { title: "This event is sold out.", tone: "border-rose-200 bg-rose-50 text-rose-900" },
  CANCELLED: { title: "This event was cancelled.", tone: "border-rose-200 bg-rose-50 text-rose-900" },
};

export function RegistrationAvailability({ availability }: { availability: EventAvailability }) {
  const state = STATE_COPY[availability.state];
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-4">
        <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${state.tone}`} role="status">
          {state.title}
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-foreground">Total registered</p>
            <p className="text-sm text-muted-foreground">{availability.totalRegistered}{availability.maxRegistrations != null ? ` / ${availability.maxRegistrations}` : ""}</p>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {availability.overallRemaining} seat{availability.overallRemaining === 1 ? "" : "s"} remaining overall.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border bg-card p-5">
        <h3 className="text-sm font-semibold text-foreground">Ticket categories</h3>
        <div className="mt-4 space-y-3">
          {availability.categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">No ticket categories available.</p>
          ) : (
            availability.categories.map((category) => (
              <div key={category.id} className="flex items-center justify-between gap-4 rounded-xl border bg-background px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">{category.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{category.quantity} total</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-foreground">{category.remaining}</p>
                  <p className="text-xs text-muted-foreground">remaining</p>
                </div>
              </div>
            ))
          )}
        </div>
        <p className="mt-5 text-sm text-muted-foreground">The registration form will be enabled in the next step.</p>
      </div>
    </div>
  );
}