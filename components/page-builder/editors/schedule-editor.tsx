"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { ScheduleContent } from "@/src/lib/validators/sections";

export function ScheduleEditor({ value, onChange }: { value: ScheduleContent; onChange: (next: ScheduleContent) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label>Schedule items</Label>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...value, items: [...value.items, { time: "", title: "", description: "", speaker: "" }] })}>Add item</Button>
      </div>
      {value.items.map((item, i) => (
        <div key={i} className="space-y-3 rounded-lg border p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label>Time</Label><Input value={item.time} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, time: e.target.value } : it) })} placeholder="10:00 AM" /></div>
            <div className="space-y-2"><Label>Title</Label><Input value={item.title} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, title: e.target.value } : it) })} placeholder="Session title" /></div>
          </div>
          <div className="space-y-2"><Label>Description</Label><Textarea rows={2} value={item.description ?? ""} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, description: e.target.value } : it) })} placeholder="Optional description" /></div>
          <div className="flex items-end gap-2">
            <div className="flex-1 space-y-2"><Label>Speaker (optional)</Label><Input value={item.speaker ?? ""} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, speaker: e.target.value } : it) })} placeholder="Speaker name" /></div>
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ ...value, items: value.items.filter((_, idx) => idx !== i) })}>Remove</Button>
          </div>
        </div>
      ))}
      {value.items.length === 0 ? <p className="text-xs text-muted-foreground">No schedule items yet.</p> : null}
    </div>
  );
}