"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FormRenderer } from "@/src/components/form-renderer";
import type { FormFieldDefinition } from "@/src/lib/validators/dynamic-form";
import type { EventAvailability } from "@/src/services/availability";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STATE_MESSAGES: Record<EventAvailability["state"], string> = {
  NOT_PUBLISHED: "This event is not published yet.",
  NOT_STARTED: "Registration has not opened yet.",
  OPEN: "Registration is open.",
  CLOSED_MANUAL: "Registration is closed by the organizer.",
  CLOSED_DATE: "Registration is closed.",
  SOLD_OUT: "This event is sold out.",
  CANCELLED: "This event was cancelled.",
};

export function PublicRegistration({
  slug,
  availability,
  fields,
}: {
  slug: string;
  availability: EventAvailability;
  fields: FormFieldDefinition[];
}) {
  const router = useRouter();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => {
    const firstOpen = availability.categories.find((c) => c.remaining > 0);
    return firstOpen?.id ?? availability.categories[0]?.id ?? "";
  });
  const [formError, setFormError] = useState<string | null>(null);

  const isOpen = availability.state === "OPEN";
  const selectedCategory = useMemo(
    () => availability.categories.find((c) => c.id === selectedCategoryId) ?? null,
    [availability.categories, selectedCategoryId],
  );
  const selectedSoldOut = selectedCategory ? selectedCategory.remaining <= 0 : false;
  const canSubmit = isOpen && !!selectedCategory && !selectedSoldOut;

  async function handleSubmit(values: Record<string, unknown>) {
    setFormError(null);
    if (!selectedCategoryId) {
      const message = "Please select a ticket category.";
      setFormError(message);
      throw new Error(message);
    }
    if (!canSubmit) {
      const message = STATE_MESSAGES[availability.state];
      setFormError(message);
      throw new Error(message);
    }

    const res = await fetch(`/api/public/events/${slug}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketCategoryId: selectedCategoryId, values }),
    });
    const body = await res.json().catch(() => null);

    if (!res.ok) {
      const message = body?.error?.message ?? "Could not complete registration.";
      throw new Error(message);
    }

    const code = body?.data?.code as string | undefined;
    if (!code) {
      throw new Error("Registration completed but confirmation code was missing.");
    }

    router.push(`/event/${slug}/confirmation/${encodeURIComponent(code)}`);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <div className="space-y-4">
        <Alert className={cn(
          availability.state === "OPEN"
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : availability.state === "NOT_STARTED"
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : ""
        )}>
          <AlertDescription>{STATE_MESSAGES[availability.state]}</AlertDescription>
        </Alert>

        <Card className="gap-0 py-0">
          <CardHeader className="border-b px-5 py-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-sm">Ticket category</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">Choose one category. Sold-out categories are disabled.</p>
              </div>
              <p className="text-xs text-muted-foreground">
                {availability.overallRemaining} seat{availability.overallRemaining === 1 ? "" : "s"} left
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 px-5 py-4">
            {availability.categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No ticket categories available.</p>
            ) : (
              availability.categories.map((category) => {
                const soldOut = category.remaining <= 0;
                const selected = selectedCategoryId === category.id;
                return (
                  <label
                    key={category.id}
                    className={cn(
                      "flex cursor-pointer items-start justify-between gap-4 rounded-xl border px-4 py-3 transition-colors",
                      soldOut ? "cursor-not-allowed opacity-60" : "hover:bg-muted/30",
                      selected ? "border-[var(--event-primary)] bg-[color-mix(in_srgb,var(--event-primary)_6%,white)] ring-1 ring-[color-mix(in_srgb,var(--event-primary)_25%,white)]" : "border-border bg-background",
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <input
                        type="radio"
                        name="ticketCategory"
                        value={category.id}
                        checked={selected}
                        disabled={soldOut}
                        onChange={() => setSelectedCategoryId(category.id)}
                        className="mt-1 size-4 accent-[var(--event-primary)]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">{category.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {soldOut ? "Sold out" : `${category.remaining} of ${category.quantity} seats remaining`}
                        </p>
                      </div>
                    </div>
                    <Badge variant={soldOut ? "secondary" : "outline"} className={cn(!soldOut && "border-emerald-200 bg-emerald-50 text-emerald-800")}>
                      {soldOut ? "Unavailable" : "Available"}
                    </Badge>
                  </label>
                );
              })
            )}
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground">
          Total registered: {availability.totalRegistered}
          {availability.maxRegistrations != null ? ` / ${availability.maxRegistrations}` : ""}.
        </p>
      </div>

      <Card className="py-0 gap-0">
        <CardContent className="p-5 sm:p-6">
        <div className="mb-5">
          <h3 className="text-base font-semibold text-foreground">Your details</h3>
          <p className="mt-1 text-sm text-muted-foreground">Fill in the form to confirm your registration.</p>
        </div>

        {!isOpen ? (
          <Alert className="mb-4">
            <AlertDescription>{STATE_MESSAGES[availability.state]} The registration form is disabled.</AlertDescription>
          </Alert>
        ) : null}

        {formError ? <Alert variant="destructive" className="mb-4"><AlertDescription>{formError}</AlertDescription></Alert> : null}

        <FormRenderer
          key={selectedCategoryId}
          fields={fields}
          submitLabel="Complete registration"
          onSubmit={handleSubmit}
          disabled={!canSubmit}
        />
        </CardContent>
      </Card>
    </div>
  );
}