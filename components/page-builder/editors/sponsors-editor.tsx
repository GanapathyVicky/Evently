"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { SponsorsContent } from "@/src/lib/validators/sections";

export function SponsorsEditor({ value, onChange, onUpload }: { value: SponsorsContent; onChange: (next: SponsorsContent) => void; onUpload: (file: File) => Promise<string> }) {
  async function pickLogo(index: number, file: File | null) {
    if (!file) return;
    const url = await onUpload(file);
    onChange({ ...value, items: value.items.map((it, i) => i === index ? { ...it, logoUrl: url } : it) });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label>Sponsors</Label>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...value, items: [...value.items, { name: "", tier: "Sponsor", logoUrl: "", website: "" }] })}>Add sponsor</Button>
      </div>
      {value.items.map((item, i) => (
        <div key={i} className="space-y-3 rounded-lg border p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label>Name</Label><Input value={item.name} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, name: e.target.value } : it) })} /></div>
            <div className="space-y-2"><Label>Tier</Label><Input value={item.tier ?? ""} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, tier: e.target.value } : it) })} placeholder="Gold / Silver / Partner" /></div>
          </div>
          <div className="space-y-2"><Label>Website</Label><Input value={item.website ?? ""} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, website: e.target.value } : it) })} placeholder="https://..." /></div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-2">
              <Label>Logo</Label>
              <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void pickLogo(i, e.target.files?.[0] ?? null)} />
            </div>
            {item.logoUrl ? <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, logoUrl: "" } : it) })}>Remove logo</Button> : null}
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ ...value, items: value.items.filter((_, idx) => idx !== i) })}>Remove</Button>
          </div>
          {item.logoUrl ? <img src={item.logoUrl} alt={item.name || "Sponsor logo"} className="h-14 w-auto max-w-[180px] rounded border bg-white object-contain p-2" /> : null}
        </div>
      ))}
      {value.items.length === 0 ? <p className="text-xs text-muted-foreground">No sponsors yet.</p> : null}
    </div>
  );
}