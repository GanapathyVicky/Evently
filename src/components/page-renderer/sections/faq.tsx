import { parseSectionContent, type PageSectionRecord } from "@/src/lib/validators/sections";
import { SectionShell } from "./about";

export function FaqSection({ section }: { section: PageSectionRecord }) {
  const content = parseSectionContent("FAQ", section.content);
  return (
    <SectionShell section={section}>
      {content.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Questions and answers will be added soon.</p>
      ) : (
        <div className="space-y-3">
          {content.items.map((item, i) => (
            <details key={i} className="group rounded-2xl border bg-card px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <span aria-hidden="true" className="shrink-0 text-muted-foreground transition-transform group-open:rotate-45">+</span>
              </summary>
              <div className="pt-3 text-sm leading-6 text-muted-foreground">
                <p className="whitespace-pre-line">{item.answer}</p>
              </div>
            </details>
          ))}
        </div>
      )}
    </SectionShell>
  );
}