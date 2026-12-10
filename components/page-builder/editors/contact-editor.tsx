"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ContactContent } from "@/src/lib/validators/sections";

export function ContactEditor({ value, onChange }: { value: ContactContent; onChange: (next: ContactContent) => void }) {
  function set<K extends keyof ContactContent>(key: K, val: string) {
    onChange({ ...value, [key]: val });
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><Label>Name</Label><Input value={value.name ?? ""} onChange={(e) => set("name", e.target.value)} /></div>
      <div className="space-y-2"><Label>Email</Label><Input type="email" value={value.email ?? ""} onChange={(e) => set("email", e.target.value)} /></div>
      <div className="space-y-2"><Label>Phone</Label><Input value={value.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></div>
      <div className="space-y-2"><Label>Website</Label><Input value={value.website ?? ""} onChange={(e) => set("website", e.target.value)} placeholder="https://..." /></div>
      <div className="space-y-2"><Label>Instagram</Label><Input value={value.instagram ?? ""} onChange={(e) => set("instagram", e.target.value)} placeholder="https://instagram.com/..." /></div>
      <div className="space-y-2"><Label>X</Label><Input value={value.x ?? ""} onChange={(e) => set("x", e.target.value)} placeholder="https://x.com/..." /></div>
      <div className="space-y-2 sm:col-span-2"><Label>LinkedIn</Label><Input value={value.linkedin ?? ""} onChange={(e) => set("linkedin", e.target.value)} placeholder="https://linkedin.com/..." /></div>
    </div>
  );
}