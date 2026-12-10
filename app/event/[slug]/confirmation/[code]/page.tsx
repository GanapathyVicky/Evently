import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/src/lib/prisma";
import { formatDateTime } from "@/src/lib/format";
import { eventFontVariables } from "@/src/components/page-renderer/fonts";
import { parseEventTheme } from "@/src/lib/validators/sections";

type PageProps = { params: Promise<{ slug: string; code: string }> };

export default function ConfirmationPage({ params }: PageProps) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading confirmation...</div>}>
      <ConfirmationContent params={params} />
    </Suspense>
  );
}

async function ConfirmationContent({ params }: PageProps) {
  const { slug, code } = await params;
  const registration = await prisma.registration.findFirst({
    where: {
      registrationCode: code,
      event: { slug },
    },
    select: {
      registrationCode: true,
      fullName: true,
      createdAt: true,
      ticketCategory: { select: { name: true } },
      event: {
        select: {
          name: true,
          slug: true,
          startAt: true,
          endAt: true,
          mode: true,
          venue: true,
          onlineLink: true,
          theme: true,
        },
      },
    },
  });

  if (!registration) notFound();

  const { event } = registration;
  const theme = parseEventTheme(event.theme);
  const venueLabel = event.mode === "ONLINE" ? (event.onlineLink || "Online event") : (event.venue || "Venue to be announced");

  return (
    <div className={`min-h-screen bg-background text-foreground ${eventFontVariables}`} style={{ ["--event-primary" as string]: theme.primaryColor || "#0f766e" }}>
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="rounded-3xl border bg-card p-6 shadow-sm sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--event-primary)]">Registration confirmed</p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">You&apos;re registered</h1>
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            Your spot for <span className="font-medium text-foreground">{event.name}</span> is confirmed. A confirmation email has been sent.
          </p>

          <dl className="mt-8 grid gap-4 rounded-2xl border bg-muted/20 p-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Registration ID</dt>
              <dd className="mt-2 text-base font-semibold text-foreground">{registration.registrationCode}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Participant</dt>
              <dd className="mt-2 text-base text-foreground">{registration.fullName}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Ticket category</dt>
              <dd className="mt-2 text-base text-foreground">{registration.ticketCategory.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Event</dt>
              <dd className="mt-2 text-base text-foreground">{event.name}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Date &amp; time (IST)</dt>
              <dd className="mt-2 text-sm leading-6 text-foreground">{formatDateTime(event.startAt)} to {formatDateTime(event.endAt)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Venue</dt>
              <dd className="mt-2 text-sm leading-6 text-foreground break-words [overflow-wrap:anywhere]">{venueLabel}</dd>
            </div>
          </dl>

          <div className="mt-8">
            <Link href={`/event/${event.slug}`} className="inline-flex items-center rounded-md px-4 py-2 text-sm font-medium text-white" style={{ backgroundColor: "var(--event-primary)" }}>
              Back to event
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
