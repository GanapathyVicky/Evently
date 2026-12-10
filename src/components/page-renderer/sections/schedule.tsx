import { parseSectionContent, type PageSectionRecord } from "@/src/lib/validators/sections";
import { SectionShell } from "./about";

export function ScheduleSection({ section }: { section: PageSectionRecord }) {
  const content = parseSectionContent("SCHEDULE", section.content);
  return (
    <SectionShell section={section}>
      {content.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Schedule will be announced soon.</p>
      ) : (
        <div className="space-y-4">
          {content.items.map((item, i) => (
            <div key={i} className="grid gap-3 rounded-2xl border bg-card p-5 sm:grid-cols-[160px_minmax(0,1fr)] sm:items-start">
              <div className="text-sm font-semibold text-[var(--event-primary)]">{item.time || "TBA"}</div>
              <div>
                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                {item.description ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p> : null}
                {item.speaker ? <p className="mt-3 text-sm font-medium text-foreground">Speaker: {item.speaker}</p> : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionShell>
  );
}