import { parseSectionContent, type PageSectionRecord } from "@/src/lib/validators/sections";
import { SectionShell } from "./about";

export function VenueSection({ section }: { section: PageSectionRecord }) {
  const content = parseSectionContent("VENUE", section.content);
  const hasContent = content.address || content.mapLink || content.note || content.onlineLink;
  return (
    <SectionShell section={section}>
      {!hasContent ? (
        <p className="text-sm text-muted-foreground">Venue details will be announced soon.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="rounded-2xl border bg-card p-6">
            {content.address ? (
              <div>
                <p className="text-sm font-medium text-foreground">Address</p>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">{content.address}</p>
              </div>
            ) : null}
            {content.onlineLink ? (
              <div className={content.address ? "mt-5" : ""}>
                <p className="text-sm font-medium text-foreground">Online link</p>
                <a href={content.onlineLink} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-[var(--event-primary)] underline underline-offset-4">
                  Join online
                </a>
              </div>
            ) : null}
            {content.mapLink ? (
              <div className={content.address || content.onlineLink ? "mt-5" : ""}>
                <a href={content.mapLink} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-md border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">
                  Open map
                </a>
              </div>
            ) : null}
          </div>
          {content.note ? (
            <div className="rounded-2xl border bg-muted/30 p-6">
              <p className="text-sm font-medium text-foreground">Note</p>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">{content.note}</p>
            </div>
          ) : null}
        </div>
      )}
    </SectionShell>
  );
}