import { parseSectionContent, type PageSectionRecord } from "@/src/lib/validators/sections";
import { SectionShell } from "./about";

function safeHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try { const p = new URL(url); return p.protocol === "http:" || p.protocol === "https:" ? url : null; } catch { return null; }
}
function safeImgSrc(url: string | null | undefined): string | null {
  const s = safeHref(url);
  if (!s) return null;
  return s;
}

export function SponsorsSection({ section }: { section: PageSectionRecord }) {
  const content = parseSectionContent("SPONSORS", section.content);
  const groups = new Map<string, typeof content.items>();
  for (const item of content.items) {
    const tier = item.tier?.trim() || "Sponsor";
    const list = groups.get(tier) ?? [];
    list.push(item);
    groups.set(tier, list);
  }

  return (
    <SectionShell section={section}>
      {content.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sponsors will be announced soon.</p>
      ) : (
        <div className="space-y-8">
          {Array.from(groups.entries()).map(([tier, items]) => (
            <div key={tier}>
              <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{tier}</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((item, i) => {
                  const logo = safeImgSrc(item.logoUrl);
                  const website = safeHref(item.website);
                  const inner = (
                    <div className="flex min-h-28 items-center justify-center rounded-2xl border bg-card p-5 text-center">
                      {logo ? (
                        <img src={logo} alt={item.name} className="max-h-14 w-auto max-w-full object-contain" loading="lazy" />
                      ) : (
                        <span className="text-base font-semibold text-foreground">{item.name}</span>
                      )}
                    </div>
                  );
                  return website ? (
                    <a key={i} href={website} target="_blank" rel="noreferrer noopener" className="block transition-opacity hover:opacity-85">
                      {inner}
                    </a>
                  ) : (
                    <div key={i}>{inner}</div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionShell>
  );
}