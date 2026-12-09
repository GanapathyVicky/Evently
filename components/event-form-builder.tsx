"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, ChevronUp, ChevronDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { FormRenderer } from "@/src/components/form-renderer";
import { FIELD_TYPES, slugifyFieldKey, type FieldTypeValue, type FormFieldDefinition } from "@/src/lib/validators/dynamic-form";

type BuilderField = FormFieldDefinition & { id: string; locked?: boolean };

const LOCKED_KEYS = new Set(["full_name", "email"]);

const PRESETS: { label: string; field: Omit<BuilderField, "id" | "key"> & { key?: string } }[] = [
  { label: "Phone", field: { label: "Phone number", type: "PHONE", required: false, placeholder: "Your phone number", options: [], validation: null } },
  { label: "College/University", field: { label: "College/University", type: "SHORT_TEXT", required: false, placeholder: "Your college or university", options: [], validation: null } },
  { label: "Course/Branch", field: { label: "Course/Branch", type: "SHORT_TEXT", required: false, placeholder: "Your course or branch", options: [], validation: null } },
  { label: "Year of Study", field: { label: "Year of Study", type: "DROPDOWN", required: false, placeholder: "Select year", options: ["1st year", "2nd year", "3rd year", "4th year", "5th year", "Other"], validation: null } },
  { label: "Company", field: { label: "Company", type: "SHORT_TEXT", required: false, placeholder: "Your company", options: [], validation: null } },
  { label: "Designation", field: { label: "Designation", type: "SHORT_TEXT", required: false, placeholder: "Your role", options: [], validation: null } },
  { label: "Age", field: { label: "Age", type: "NUMBER", required: false, placeholder: "Your age", options: [], validation: { min: 1, max: 120 } } },
  { label: "Gender", field: { label: "Gender", type: "RADIO", required: false, placeholder: null, options: ["Male", "Female", "Non-binary", "Prefer not to say"], validation: null } },
  { label: "Address", field: { label: "Address", type: "LONG_TEXT", required: false, placeholder: "Your address", options: [], validation: null } },
];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function needsOptions(type: FieldTypeValue) {
  return type === "DROPDOWN" || type === "RADIO" || type === "CHECKBOX";
}

function supportsTextValidation(type: FieldTypeValue) {
  return type === "SHORT_TEXT" || type === "LONG_TEXT";
}

function supportsNumberValidation(type: FieldTypeValue) {
  return type === "NUMBER";
}

function uniqueKey(base: string, existing: Set<string>, currentKey?: string) {
  const clean = base || "field";
  if (clean === currentKey) return clean;
  if (!existing.has(clean)) return clean;
  let i = 2;
  while (existing.has(`${clean}_${i}`)) i += 1;
  return `${clean}_${i}`;
}

function normalizeBuilderField(field: BuilderField, index: number, all: BuilderField[]): BuilderField {
  const existing = new Set(all.filter((_, i) => i !== index).map((f) => f.key));
  const locked = LOCKED_KEYS.has(field.key) || !!field.locked;
  const key = locked ? field.key : uniqueKey(slugifyFieldKey(field.label) || field.key || "field", existing, field.key);
  return {
    ...field,
    key,
    label: field.label,
    required: locked ? true : field.required,
    type: locked ? (field.key === "email" ? "EMAIL" : "SHORT_TEXT") : field.type,
    options: needsOptions(field.type) ? (field.options ?? []) : [],
    validation: field.validation ?? null,

    locked,
  };
}

function toBuilderFields(fields: FormFieldDefinition[]): BuilderField[] {
  return fields.slice()
    .slice()
  
    .map((f) => ({
      id: uid(),
      key: f.key,
      label: f.label,
      type: f.type,
      required: f.required,
      placeholder: f.placeholder ?? "",
      options: Array.isArray(f.options) ? (f.options as string[]) : [],
      validation: (f.validation as BuilderField["validation"]) ?? null,
      locked: LOCKED_KEYS.has(f.key),
    }));
}

export function EventFormBuilder({ eventId }: { eventId: string }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<BuilderField[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/events/${eventId}/form-fields`, { cache: "no-store" });
        const body = await res.json().catch(() => null);
        if (!res.ok) {
          setError(body?.error?.message ?? "Failed to load form fields");
          return;
        }
        const next = toBuilderFields((body?.data?.fields ?? []) as FormFieldDefinition[]);
        setFields(next);
        setSelectedId(next[0]?.id ?? null);
        setSavedSnapshot(JSON.stringify(next.map((f) => ({ key: f.key, label: f.label, type: f.type, required: f.required, placeholder: f.placeholder ?? null, options: f.options ?? [], validation: f.validation ?? null }))));
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, [eventId]);

  const selected = fields.find((f) => f.id === selectedId) ?? null;

  const snapshot = useMemo(() => JSON.stringify(fields.map((f) => ({ key: f.key, label: f.label, type: f.type, required: f.required, placeholder: f.placeholder ?? null, options: f.options ?? [], validation: f.validation ?? null }))), [fields]);
  const dirty = savedSnapshot !== "" && snapshot !== savedSnapshot;

  function updateFields(updater: (prev: BuilderField[]) => BuilderField[]) {
    setFields((prev) => {
      const next = updater(prev);
      return next.map((f, i, arr) => normalizeBuilderField(f, i, arr));
    });
  }

  function addField(type: FieldTypeValue, preset?: (typeof PRESETS)[number]["field"]) {
    const baseLabel = preset?.label ?? (type === "SHORT_TEXT" ? "New field" : `New ${type.toLowerCase().replace("_", " ")} field`);
    updateFields((prev) => {
      const existing = new Set(prev.map((f) => f.key));
      const key = uniqueKey(slugifyFieldKey(baseLabel) || "field", existing);
      const next: BuilderField = {
        id: uid(),
        key,
        label: baseLabel,
        type,
        required: preset?.required ?? false,
        placeholder: preset?.placeholder ?? "",
        options: preset?.options ?? (needsOptions(type) ? ["Option 1", "Option 2"] : []),
        validation: preset?.validation ?? null,
      };
      return [...prev, next];
    });
    // select the newly added field after state update tick
    setTimeout(() => {
      setFields((prev) => {
        setSelectedId(prev[prev.length - 1]?.id ?? null);
        return prev;
      });
    }, 0);
  }

  function move(id: string, dir: -1 | 1) {
    updateFields((prev) => {
      const index = prev.findIndex((f) => f.id === id);
      const target = index + dir;
      if (index < 0 || target < 0 || target >= prev.length) return prev;
      const next = prev.slice();
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  function removeField(id: string) {
    const field = fields.find((f) => f.id === id);
    if (!field || field.locked) return;
    updateFields((prev) => prev.filter((f) => f.id !== id));
    setSelectedId((prev) => (prev === id ? fields.find((f) => f.id !== id)?.id ?? null : prev));
  }

  function patchSelected(patch: Partial<BuilderField>) {
    if (!selected) return;
    updateFields((prev) => prev.map((f) => (f.id === selected.id ? { ...f, ...patch } : f)));
  }

  async function save() {
    setSaving(true);
    try {
      const payload = {
        fields: fields.map((f, i) => ({
          key: f.key,
          label: f.label,
          type: f.type,
          required: f.required,
          placeholder: f.placeholder || null,
          options: needsOptions(f.type) ? (f.options ?? []).map((o) => o.trim()).filter(Boolean) : null,
          validation: f.validation ?? null,
          position: i,
        })),
      };

      const res = await fetch(`/api/events/${eventId}/form-fields`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(body?.error?.message ?? "Could not save form");
        return;
      }
      const next = toBuilderFields((body?.data?.fields ?? []) as FormFieldDefinition[]);
      setFields(next);
      setSelectedId((prev) => next.find((f) => f.id === prev)?.id ?? next[0]?.id ?? null);
      setSavedSnapshot(JSON.stringify(next.map((f) => ({ key: f.key, label: f.label, type: f.type, required: f.required, placeholder: f.placeholder ?? null, options: f.options ?? [], validation: f.validation ?? null }))));
      toast.success("Registration form saved");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Skeleton className="h-[520px] rounded-xl" />
        <Skeleton className="h-[520px] rounded-xl" />
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-destructive" role="alert">{error}</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Build the form attendees will fill when registering.</p>
          {dirty ? <p className="mt-1 text-xs font-medium text-amber-700">Unsaved changes</p> : <p className="mt-1 text-xs text-muted-foreground">All changes saved</p>}
        </div>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" />} nativeButton>
              <Plus className="size-4" />
              Add field
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {PRESETS.map((preset) => (
                <DropdownMenuItem key={preset.label} onClick={() => addField(preset.field.type, preset.field)}>
                  {preset.label}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => addField("SHORT_TEXT")}>Custom field...</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button onClick={save} disabled={saving || !dirty}>{saving ? "Saving..." : "Save form"}</Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Fields</CardTitle>
              <CardDescription>Reorder, edit, or remove fields. Full name and email are required.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {fields.map((field, index) => {
                const active = field.id === selectedId;
                const locked = !!field.locked;
                return (
                  <div
                    key={field.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedId(field.id)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelectedId(field.id); } }}
                    className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-muted/30"}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium text-foreground">{field.label || "Untitled field"}</span>
                        <Badge variant="outline">{field.type.toLowerCase().replace("_", " ")}</Badge>
                        {locked ? <Badge variant="secondary">locked</Badge> : null}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{field.key}</p>
                    </div>
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">Required</span>
                        <Switch checked={field.required} disabled={locked} onCheckedChange={(v) => updateFields((prev) => prev.map((f) => f.id === field.id ? { ...f, required: !!v } : f))} />
                      </div>
                      <Button type="button" variant="ghost" size="icon" onClick={() => move(field.id, -1)} disabled={index === 0} aria-label="Move up"><ChevronUp className="size-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" onClick={() => move(field.id, 1)} disabled={index === fields.length - 1} aria-label="Move down"><ChevronDown className="size-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeField(field.id)} disabled={locked} aria-label="Delete field"><Trash2 className="size-4" /></Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Field settings</CardTitle>
              <CardDescription>{selected ? "Edit the selected field." : "Select a field to edit it."}</CardDescription>
            </CardHeader>
            <CardContent>
              {!selected ? (
                <p className="text-sm text-muted-foreground">No field selected.</p>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Label</Label>
                    <Input value={selected.label} onChange={(e) => patchSelected({ label: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Placeholder</Label>
                    <Input value={selected.placeholder ?? ""} onChange={(e) => patchSelected({ placeholder: e.target.value })} disabled={selected.type === "CHECKBOX" || selected.type === "RADIO"} />
                  </div>
                  {!selected.locked ? (
                    <div className="space-y-2">
                      <Label>Field type</Label>
                      <Select value={selected.type} onValueChange={(v) => {
                        const type = (v as FieldTypeValue) ?? "SHORT_TEXT";
                        patchSelected({
                          type,
                          options: needsOptions(type) ? (selected.options && selected.options.length > 0 ? selected.options : ["Option 1", "Option 2"]) : [],
                          validation: null,
                        });
                      }}>
                        <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {FIELD_TYPES.map((t) => <SelectItem key={t} value={t}>{t.toLowerCase().replaceAll("_", " ")}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}

                  {needsOptions(selected.type) ? (
                    <div className="space-y-2">
                      <Label>Options (one per line)</Label>
                      <Textarea
                        rows={5}
                        value={(selected.options ?? []).join("\n")}
                        onChange={(e) => patchSelected({ options: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
                        placeholder={"Option 1\nOption 2"}
                      />
                      <p className="text-xs text-muted-foreground">At least 2 unique options required.</p>
                    </div>
                  ) : null}

                  {supportsTextValidation(selected.type) ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Min length</Label>
                        <Input type="number" min={0} value={selected.validation?.minLength ?? ""} onChange={(e) => patchSelected({ validation: { ...(selected.validation ?? {}), minLength: e.target.value === "" ? undefined : Number(e.target.value) } })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Max length</Label>
                        <Input type="number" min={0} value={selected.validation?.maxLength ?? ""} onChange={(e) => patchSelected({ validation: { ...(selected.validation ?? {}), maxLength: e.target.value === "" ? undefined : Number(e.target.value) } })} />
                      </div>
                    </div>
                  ) : null}

                  {supportsNumberValidation(selected.type) ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Min value</Label>
                        <Input type="number" value={selected.validation?.min ?? ""} onChange={(e) => patchSelected({ validation: { ...(selected.validation ?? {}), min: e.target.value === "" ? undefined : Number(e.target.value) } })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Max value</Label>
                        <Input type="number" value={selected.validation?.max ?? ""} onChange={(e) => patchSelected({ validation: { ...(selected.validation ?? {}), max: e.target.value === "" ? undefined : Number(e.target.value) } })} />
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Live preview</CardTitle>
            <CardDescription>This is how the public registration form will look.</CardDescription>
          </CardHeader>
          <CardContent>
            <FormRenderer
              key={snapshot}
              fields={fields.map((f) => ({
                key: f.key,
                label: f.label || "Untitled field",
                type: f.type,
                required: f.required,
                placeholder: f.placeholder || null,
                options: needsOptions(f.type) ? (f.options ?? []) : null,
                validation: f.validation ?? null,
              }))}
              submitLabel="Submit preview"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}



