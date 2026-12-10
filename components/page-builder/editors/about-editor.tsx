"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { AboutContent } from "@/src/lib/validators/sections";

export function AboutEditor({ value, onChange }: { value: AboutContent; onChange: (next: AboutContent) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea rows={6} value={value.body} onChange={(e) => onChange({ ...value, body: e.target.value })} placeholder="Describe the event..." />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label>Highlights</Label>
          <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...value, highlights: [...value.highlights, ""] })}>Add highlight</Button>
        </div>
        <div className="space-y-2">
          {value.highlights.map((item, i) => (
            <div key={i} className="flex gap-2">
              <Input value={item} onChange={(e) => onChange({ ...value, highlights: value.highlights.map((h, idx) => idx === i ? e.target.value : h) })} placeholder={`Highlight ${i + 1}`} />
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ ...value, highlights: value.highlights.filter((_, idx) => idx !== i) })}>Remove</Button>
            </div>
          ))}
          {value.highlights.length === 0 ? <p className="text-xs text-muted-foreground">No highlights yet.</p> : null}
        </div>
      </div>
    </div>
  );
}