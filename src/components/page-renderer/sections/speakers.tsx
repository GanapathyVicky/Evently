import { parseSectionContent, type PageSectionRecord } from "@/src/lib/validators/sections";
import { SectionShell } from "./about";

export function SpeakersSection({ section }: { section: PageSectionRecord }) {
  const content = parseSectionContent("SPEAKERS", section.content);
  return (
    <SectionShell section={section}>
      {content.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Speakers will be announced soon.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {content.items.map((item, i) => (
            <article key={i} className="overflow-hidden rounded-2xl border bg-card">
              {item.photoUrl ? (
                <img src={item.photoUrl} alt={item.name} className="h-56 w-full object-cover" loading="lazy" />
              ) : (
                <div className="flex h-56 items-center justify-center bg-muted text-4xl font-semibold text-muted-foreground">
                  {item.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="p-5">
                <h3 className="text-base font-semibold text-foreground">{item.name}</h3>
                {item.role ? <p className="mt-1 text-sm font-medium text-[var(--event-primary)]">{item.role}</p> : null}
                {item.bio ? <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.bio}</p> : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </SectionShell>
  );
}