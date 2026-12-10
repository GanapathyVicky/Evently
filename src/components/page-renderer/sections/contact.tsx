import { parseSectionContent, type PageSectionRecord } from "@/src/lib/validators/sections";
import { SectionShell } from "./about";

function safeHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try { const p = new URL(url); return p.protocol === "http:" || p.protocol === "https:" ? url : null; } catch { return null; }
}

function LinkRow({ label, value, href }: { label: string; value?: string; href?: string }) {
  if (!value) return null;
  const safe = href ? (href.startsWith("mailto:") || href.startsWith("tel:") ? href : safeHref(href)) : null;
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      {safe ? (
        <a href={safe} target={safe.startsWith("http") ? "_blank" : undefined} rel={safe.startsWith("http") ? "noreferrer noopener" : undefined} className="mt-2 block break-words [overflow-wrap:anywhere] text-sm text-[var(--event-primary)] underline underline-offset-4">
          {value}
        </a>
      ) : (
        <p className="mt-2 break-words [overflow-wrap:anywhere] text-sm text-foreground">{value}</p>
      )}
    </div>
  );
}

export function ContactSection({ section }: { section: PageSectionRecord }) {
  const content = parseSectionContent("CONTACT", section.content);
  const has = content.name || content.email || content.phone || content.website || content.instagram || content.x || content.linkedin;
  return (
    <SectionShell section={section}>
      {!has ? (
        <p className="text-sm text-muted-foreground">Contact details will be added soon.</p>
      ) : (
        <div className="grid gap-6 rounded-2xl border bg-card p-6 sm:grid-cols-2 lg:grid-cols-3">
          <LinkRow label="Name" value={content.name} />
          <LinkRow label="Email" value={content.email} href={content.email ? `mailto:${content.email}` : undefined} />
          <LinkRow label="Phone" value={content.phone} href={content.phone ? `tel:${content.phone.replace(/\s+/g, "")}` : undefined} />
          <LinkRow label="Website" value={content.website} href={content.website} />
          <LinkRow label="Instagram" value={content.instagram ? "Instagram" : ""} href={content.instagram} />
          <LinkRow label="X" value={content.x ? "X" : ""} href={content.x} />
          <LinkRow label="LinkedIn" value={content.linkedin ? "LinkedIn" : ""} href={content.linkedin} />
        </div>
      )}
    </SectionShell>
  );
}

