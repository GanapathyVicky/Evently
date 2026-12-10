"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { VenueContent } from "@/src/lib/validators/sections";

export function VenueEditor({ value, onChange }: { value: VenueContent; onChange: (next: VenueContent) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2"><Label>Address</Label><Textarea rows={3} value={value.address ?? ""} onChange={(e) => onChange({ ...value, address: e.target.value })} placeholder="Venue address" /></div>
      <div className="space-y-2"><Label>Map link</Label><Input value={value.mapLink ?? ""} onChange={(e) => onChange({ ...value, mapLink: e.target.value })} placeholder="https://maps..." /></div>
      <div className="space-y-2"><Label>Note</Label><Textarea rows={3} value={value.note ?? ""} onChange={(e) => onChange({ ...value, note: e.target.value })} placeholder="Parking, entry gate, etc." /></div>
    </div>
  );
}