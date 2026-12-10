import type { ReactNode } from "react";
import { parseSectionContent, type PageSectionRecord } from "@/src/lib/validators/sections";

type SectionShellProps =
  | { section: PageSectionRecord; title?: never; children: ReactNode }
  | { title: string; section?: never; children: ReactNode };

export function SectionShell({ section, title, children }: SectionShellProps) {
  const heading = section?.title ?? title ?? "";
  return (
    <section className="border-t border-border/70 py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--event-primary)]">Event details</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{heading}</h2>
        </div>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}

export function AboutSection({ section }: { section: PageSectionRecord }) {
  const content = parseSectionContent("ABOUT", section.content);
  const paragraphs = content.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <SectionShell section={section}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-4 text-base leading-7 text-muted-foreground">
          {paragraphs.length > 0 ? paragraphs.map((p, i) => <p key={i}>{p}</p>) : <p>Details will be announced soon.</p>}
        </div>
        {content.highlights.length > 0 ? (
          <div className="rounded-2xl border bg-card p-6">
            <h3 className="text-sm font-semibold text-foreground">Highlights</h3>
            <ul className="mt-4 space-y-3">
              {content.highlights.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm text-muted-foreground">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--event-primary)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </SectionShell>
  );
}
