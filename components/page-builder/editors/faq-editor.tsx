"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { FaqContent } from "@/src/lib/validators/sections";

export function FaqEditor({ value, onChange }: { value: FaqContent; onChange: (next: FaqContent) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label>Questions</Label>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...value, items: [...value.items, { question: "", answer: "" }] })}>Add question</Button>
      </div>
      {value.items.map((item, i) => (
        <div key={i} className="space-y-3 rounded-lg border p-3">
          <div className="space-y-2"><Label>Question</Label><Input value={item.question} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, question: e.target.value } : it) })} /></div>
          <div className="space-y-2"><Label>Answer</Label><Textarea rows={3} value={item.answer} onChange={(e) => onChange({ ...value, items: value.items.map((it, idx) => idx === i ? { ...it, answer: e.target.value } : it) })} /></div>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ ...value, items: value.items.filter((_, idx) => idx !== i) })}>Remove</Button>
        </div>
      ))}
      {value.items.length === 0 ? <p className="text-xs text-muted-foreground">No FAQ items yet.</p> : null}
    </div>
  );
}