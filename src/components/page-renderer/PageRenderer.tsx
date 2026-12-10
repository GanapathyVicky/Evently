import type { ReactNode } from "react";
import { CalendarDays, MapPin, Globe, Clock } from "lucide-react";
import { formatDateTime } from "@/src/lib/format";
import { parseEventTheme, type PageSectionRecord } from "@/src/lib/validators/sections";
type RenderEvent = {
  name: string;
  description: string;
  category: string;
  startAt: Date | string;
  endAt: Date | string;
  mode: "ONLINE" | "OFFLINE";
  venue: string | null;
  onlineLink: string | null;
  organizerName: string;
  bannerUrl: string | null;
  logoUrl: string | null;
  organization: { name: string; logoUrl: string | null };
};
import { AboutSection } from "./sections/about";
import { ScheduleSection } from "./sections/schedule";
import { SpeakersSection } from "./sections/speakers";
import { SponsorsSection } from "./sections/sponsors";
import { VenueSection } from "./sections/venue";
import { FaqSection } from "./sections/faq";
import { ContactSection } from "./sections/contact";
import { parseSectionContent } from "@/src/lib/validators/sections";
function safeHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const p = new URL(url);
    return p.protocol === "http:" || p.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
function safeImgSrc(url: string | null | undefined): string | null {
  return safeHref(url);
}


const FONT_FAMILIES: Record<string, string> = {
  Inter: "var(--font-inter), ui-sans-serif, system-ui, sans-serif",
  Poppins: "var(--font-poppins), ui-sans-serif, system-ui, sans-serif",
  "Playfair Display": "var(--font-playfair), ui-serif, Georgia, serif",
  "Roboto Slab": "var(--font-roboto-slab), ui-serif, Georgia, serif",
};

function resolveFont(fontFamily: string) {
  return FONT_FAMILIES[fontFamily] ?? FONT_FAMILIES.Inter;
}

function renderSection(section: PageSectionRecord, event: RenderEvent) {
  switch (section.type) {
    case "ABOUT": return <AboutSection key={section.id} section={section} />;
    case "SCHEDULE": return <ScheduleSection key={section.id} section={section} />;
    case "SPEAKERS": return <SpeakersSection key={section.id} section={section} />;
    case "SPONSORS": return <SponsorsSection key={section.id} section={section} />;
    case "VENUE": {
      const c = parseSectionContent("VENUE", section.content);
      return <VenueSection key={section.id} content={c} isOnline={event.mode === "ONLINE"} venue={event.venue} onlineLink={event.onlineLink} />;
    }
    case "FAQ": return <FaqSection key={section.id} section={section} />;
    case "CONTACT": return <ContactSection key={section.id} section={section} />;
    default: return null;
  }
}

type PageRendererProps = {
  event: RenderEvent;
  sections: PageSectionRecord[];
  theme: unknown;
  registrationSlot: ReactNode;
};

function ModernTemplate({ event, sections, theme, registrationSlot }: PageRendererProps) {
  const t = parseEventTheme(theme);
  const headline = t.heroHeadline || event.name;
  const subtitle = t.heroSubtitle || event.description;
  const location = event.mode === "ONLINE" ? "Online event" : event.venue || "Venue to be announced";
  const primary = t.primaryColor || "#0f766e";
  const enabledSections = sections.filter((s) => s.enabled).sort((a, b) => a.position - b.position);

  return (
    <div
      className="min-h-screen bg-background text-foreground"
      style={{
        ["--event-primary" as string]: primary,
        ["--event-font-family" as string]: resolveFont(t.fontFamily),
        fontFamily: "var(--event-font-family)",
      }}
    >
      <header className="border-b bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            {safeImgSrc(event.logoUrl) ? (
              <img src={safeImgSrc(event.logoUrl)!} alt={`${event.name} logo`} className="h-10 w-10 rounded-lg object-cover ring-1 ring-border" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold text-white" style={{ backgroundColor: primary }}>
                {event.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{event.name}</p>
              <p className="truncate text-xs text-muted-foreground">by {event.organization.name}</p>
            </div>
          </div>
          <a href="#register" className="inline-flex shrink-0 items-center rounded-md px-4 py-2 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-90" style={{ backgroundColor: primary }}>
            Register now
          </a>
        </div>
      </header>

      <section className="relative overflow-hidden border-b">
        {safeImgSrc(event.bannerUrl) ? (
          <div className="absolute inset-0">
            <img src={safeImgSrc(event.bannerUrl)!} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(15,23,42,0.45),rgba(15,23,42,0.72))]" />
          </div>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,color-mix(in_srgb,var(--event-primary)_18%,white),transparent_40%),linear-gradient(180deg,color-mix(in_srgb,var(--event-primary)_8%,white),white)]" />
        )}
        <div className={`relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 ${event.bannerUrl ? "text-white" : ""}`}>
          <p className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${event.bannerUrl ? "bg-white/12 text-white ring-1 ring-white/20" : "bg-[color-mix(in_srgb,var(--event-primary)_10%,white)] text-[var(--event-primary)] ring-1 ring-[color-mix(in_srgb,var(--event-primary)_20%,white)]"}`}>
            {event.category}
          </p>
          <h1 className="mt-6 max-w-4xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">{headline}</h1>
          <p className={`mt-5 max-w-2xl text-base leading-7 sm:text-lg ${event.bannerUrl ? "text-white/85" : "text-muted-foreground"}`}>{subtitle}</p>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            <div className={`flex items-center gap-2 ${event.bannerUrl ? "text-white/90" : "text-foreground"}`}>
              <CalendarDays className="size-4" style={{ color: event.bannerUrl ? "white" : primary }} />
              <span>{formatDateTime(event.startAt)}</span>
            </div>
            <div className={`flex items-center gap-2 ${event.bannerUrl ? "text-white/90" : "text-foreground"}`}>
              <Clock className="size-4" style={{ color: event.bannerUrl ? "white" : primary }} />
              <span>to {formatDateTime(event.endAt)} (IST)</span>
            </div>
            <div className={`flex items-center gap-2 ${event.bannerUrl ? "text-white/90" : "text-foreground"}`}>
              {event.mode === "ONLINE" ? <Globe className="size-4" style={{ color: event.bannerUrl ? "white" : primary }} /> : <MapPin className="size-4" style={{ color: event.bannerUrl ? "white" : primary }} />}
              <span>{location}</span>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <a href="#register" className="inline-flex items-center rounded-md px-5 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90" style={{ backgroundColor: primary }}>
              Register now
            </a>
            <p className={`text-sm ${event.bannerUrl ? "text-white/75" : "text-muted-foreground"}`}>Free registration</p>
          </div>
        </div>
      </section>

      {enabledSections.map((section) => renderSection(section as PageSectionRecord, event))}

      <section id="register" className="border-t border-border/70 bg-muted/20 py-12 sm:py-16 scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--event-primary)]">Registration</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Save your seat</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">Choose a ticket category and fill in your details.</p>
          </div>
          <div className="mt-8">{registrationSlot}</div>
        </div>
      </section>

      <footer className="border-t py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>{event.name}</p>
          <p>Organized by {event.organizerName || event.organization.name}</p>
        </div>
      </footer>
    </div>
  );
}


const templates = {
  modern: ModernTemplate,
} as const;

export function PageRenderer(props: PageRendererProps) {
  const theme = parseEventTheme(props.theme);
  const Template = templates.modern;
  void theme.template;
  return <Template {...props} />;
}

