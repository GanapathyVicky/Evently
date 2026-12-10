"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { SpeakersContent } from "@/src/lib/validators/sections";

export function SpeakersEditor({ value, onChange, onUpload }: { value: SpeakersContent; onChange: (next: SpeakersContent) => void; onUpload: (file: File) => Promise<string> }) {
  async function pickPhoto(index: number, file: File | null) {
    if (!file) return;
    const url = await onUpload(file);
    onChange({ ...value, items: value.items.map((it, i) => i === index ? { ...it, photoUrl: url } : it) });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label>Speakers</Label>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...value, items: [...value.items, { name: "", role: "", bio: "", photoUrl: "" }] })}>Add speaker</Button>
      </div>
      {value.items.map((item, i) => (
        <div key={i} className="space-y-3 rounded-lg border p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label>Name</Label><Input value={item.name} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, name: e.target.value } : it) })} /></div>
            <div className="space-y-2"><Label>Role</Label><Input value={item.role ?? ""} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, role: e.target.value } : it) })} /></div>
          </div>
          <div className="space-y-2"><Label>Bio</Label><Textarea rows={2} value={item.bio ?? ""} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, bio: e.target.value } : it) })} /></div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-2">
              <Label>Photo</Label>
              <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void pickPhoto(i, e.target.files?.[0] ?? null)} />
            </div>
            {item.photoUrl ? <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, photoUrl: "" } : it) })}>Remove photo</Button> : null}
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ ...value, items: value.items.filter((_, idx) => idx !== i) })}>Remove</Button>
          </div>
          {item.photoUrl ? <img src={item.photoUrl} alt={item.name || "Speaker photo"} className="h-20 w-20 rounded-lg object-cover border" /> : null}
        </div>
      ))}
      {value.items.length === 0 ? <p className="text-xs text-muted-foreground">No speakers yet.</p> : null}
    </div>
  );
}