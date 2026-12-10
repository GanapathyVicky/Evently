import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublicEventBySlug } from "@/src/services/public-events";
import { getAvailability } from "@/src/services/availability";
import { PageRenderer } from "@/src/components/page-renderer";
import { eventFontVariables } from "@/src/components/page-renderer/fonts";
import { parseEventTheme, type PageSectionRecord } from "@/src/lib/validators/sections";
import { PublicRegistration } from "@/src/components/page-renderer/public-registration";
import type { FormFieldDefinition } from "@/src/lib/validators/dynamic-form";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);
  if (!event || event.takenDown || event.status === "DRAFT") {
    return { title: "Event not found" };
  }

  const theme = parseEventTheme(event.theme);
  const title = event.name;
  const description = theme.heroSubtitle || event.description.slice(0, 160);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: event.bannerUrl ? [{ url: event.bannerUrl }] : undefined,
    },
  };
}

export default function PublicEventPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PublicEventSkeleton />}>
      <PublicEventContent params={params} />
    </Suspense>
  );
}

function PublicEventSkeleton() {
  return (
    <div className={`min-h-screen bg-background ${eventFontVariables}`}>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="h-6 w-32 rounded bg-muted" />
        <div className="mt-6 h-14 w-full max-w-2xl rounded bg-muted" />
        <div className="mt-4 h-6 w-full max-w-xl rounded bg-muted" />
        <div className="mt-10 h-64 rounded-2xl bg-muted" />
      </div>
    </div>
  );
}

async function PublicEventContent({ params }: PageProps) {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);

  if (!event || event.takenDown || event.status === "DRAFT") {
    notFound();
  }

  const theme = parseEventTheme(event.theme);

  if (event.status === "CANCELLED") {
    return (
      <div className={`min-h-screen bg-background text-foreground ${eventFontVariables}`} style={{ ["--event-primary" as string]: theme.primaryColor || "#0f766e" }}>
        <div className="mx-auto flex min-h-screen max-w-3xl items-center px-4 py-16 sm:px-6">
          <div className="w-full rounded-3xl border bg-card p-8 text-center shadow-sm sm:p-12">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--event-primary)]">Event update</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">This event was cancelled</h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              {event.name} has been cancelled by the organizer. If you already registered, contact the organizer for more information.
            </p>
            <div className="mt-8 text-sm text-muted-foreground">
              <p>Organizer: {event.organizerName || event.organization.name}</p>
              {event.contactEmail ? <p className="mt-1">Contact: {event.contactEmail}</p> : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const availability = await getAvailability(event.id);
  const sections = event.pageSections as unknown as PageSectionRecord[];
  const fields = event.formFields.map((f) => ({
    key: f.key,
    label: f.label,
    type: f.type,
    required: f.required,
    placeholder: f.placeholder,
    options: Array.isArray(f.options) ? (f.options as string[]) : null,
    validation: (f.validation as FormFieldDefinition["validation"]) ?? null,
  })) as FormFieldDefinition[];

  return (
    <div className={eventFontVariables}>
      <PageRenderer
        event={event}
        sections={sections}
        theme={event.theme}
        registrationSlot={
          availability ? (
            <PublicRegistration slug={event.slug} availability={availability} fields={fields} />
          ) : (
            <div className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground">Registration information is unavailable.</div>
          )
        }
      />
    </div>
  );
}
