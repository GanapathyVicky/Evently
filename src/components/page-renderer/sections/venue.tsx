import { SectionShell } from "./about";

function safeHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try { const p = new URL(url); return p.protocol === "http:" || p.protocol === "https:" ? url : null; } catch { return null; }
}

type VenueContent = { address?: string; mapLink?: string; note?: string; onlineLink?: string };

export function VenueSection({
  content,
  isOnline,
  venue,
  onlineLink,
}: {
  content: VenueContent;
  isOnline: boolean;
  venue: string | null;
  onlineLink: string | null;
}) {
  const mapLink = safeHref(content.mapLink);
  const resolvedOnline = safeHref(content.onlineLink) ?? safeHref(onlineLink);
  const address = content.address?.trim() || (venue ?? "");
  const hasContent = address || mapLink || content.note || resolvedOnline;
  return (
    <SectionShell title="Venue">
      {!hasContent ? (
        <p className="text-sm text-muted-foreground">Venue details will be announced soon.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="rounded-2xl border bg-card p-6">
            {address ? (
              <div>
                <p className="text-sm font-medium text-foreground">{isOnline ? "Location" : "Address"}</p>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">{address}</p>
              </div>
            ) : null}
            {resolvedOnline ? (
              <div className={address ? "mt-5" : ""}>
                <p className="text-sm font-medium text-foreground">Online link</p>
                <a href={resolvedOnline} target="_blank" rel="noreferrer noopener" className="mt-2 inline-block text-sm text-[var(--event-primary)] underline underline-offset-4">
                  Join online
                </a>
              </div>
            ) : null}
            {mapLink ? (
              <div className={address || resolvedOnline ? "mt-5" : ""}>
                <a href={mapLink} target="_blank" rel="noreferrer noopener" className="inline-flex items-center rounded-md border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">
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
