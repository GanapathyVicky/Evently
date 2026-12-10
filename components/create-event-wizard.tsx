"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { z } from "zod";
import { EVENT_CATEGORIES, createEventSchema } from "@/src/lib/validators/event";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type FormState = {
  name: string;
  category: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: "ONLINE" | "OFFLINE";
  venue: string;
  onlineLink: string;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl: string;
  logoUrl: string;
};

const initial: FormState = {
  name: "",
  category: "",
  description: "",
  date: "",
  startTime: "",
  endTime: "",
  mode: "OFFLINE",
  venue: "",
  onlineLink: "",
  organizerName: "",
  contactEmail: "",
  contactPhone: "",
  bannerUrl: "",
  logoUrl: "",
};

const steps = ["Basics", "Date & venue", "Organizer & media", "Review"] as const;

function toIso(date: string, time: string) {
  if (!date || !time) return "";
  const d = new Date(`${date}T${time}`);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString();
}

function buildPayload(values: FormState) {
  return {
    name: values.name,
    category: values.category,
    description: values.description,
    startAt: toIso(values.date, values.startTime),
    endAt: toIso(values.date, values.endTime),
    mode: values.mode,
    venue: values.mode === "OFFLINE" ? values.venue : "",
    onlineLink: values.mode === "ONLINE" ? values.onlineLink : "",
    organizerName: values.organizerName,
    contactEmail: values.contactEmail,
    contactPhone: values.contactPhone,
    bannerUrl: values.bannerUrl || "",
    logoUrl: values.logoUrl || "",
  };
}

function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function CreateEventWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState<"banner" | "logo" | null>(null);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function validateCurrentStep(): boolean {
    const payload = buildPayload(values);
    const parsed = createEventSchema.safeParse(payload);
    const nextErrors: Record<string, string> = parsed.success ? {} : fieldErrors(parsed.error);

    // Step-specific gating so users only see relevant errors.
    const stepFields: string[][] = [
      ["name", "category", "description"],
      ["startAt", "endAt", "mode", "venue", "onlineLink", "date", "startTime", "endTime"],
      ["organizerName", "contactEmail", "contactPhone", "bannerUrl", "logoUrl"],
      [],
    ];

    if (step === 1) {
      if (!values.date) nextErrors.date = "Date is required";
      if (!values.startTime) nextErrors.startTime = "Start time is required";
      if (!values.endTime) nextErrors.endTime = "End time is required";
      // map startAt/endAt to friendly fields
      if (nextErrors.startAt && !nextErrors.startTime) nextErrors.startTime = nextErrors.startAt;
      if (nextErrors.endAt && !nextErrors.endTime) nextErrors.endTime = nextErrors.endAt;
    }

    const allowed = new Set(stepFields[step]);
    const filtered: Record<string, string> = {};
    for (const [k, v] of Object.entries(nextErrors)) {
      if (allowed.has(k)) filtered[k] = v;
    }

    // cross-field checks for step 1
    if (step === 1) {
      if (values.mode === "OFFLINE" && !values.venue.trim()) filtered.venue = "Venue is required for offline events";
      if (values.mode === "ONLINE" && !values.onlineLink.trim()) filtered.onlineLink = "Online link is required for online events";
      if (values.date && values.startTime && values.endTime) {
        const start = new Date(`${values.date}T${values.startTime}`);
        const end = new Date(`${values.date}T${values.endTime}`);
        if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start >= end) {
          filtered.endTime = "End time must be after start time";
        }
      }
    }

    setErrors(filtered);
    return Object.keys(filtered).length === 0;
  }

  function next() {
    if (validateCurrentStep()) setStep((s) => Math.min(s + 1, steps.length - 1));
  }

  function back() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
  }

  async function upload(kind: "banner" | "logo", file: File) {
    setUploading(kind);
    setServerError(null);
    try {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("folder", "evently/events");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = body?.error?.message ?? "Upload failed";
        setErrors((p) => ({ ...p, [kind === "banner" ? "bannerUrl" : "logoUrl"]: msg }));
        return;
      }
      const url = body?.data?.url as string | undefined;
      if (url) set(kind === "banner" ? "bannerUrl" : "logoUrl", url);
    } finally {
      setUploading(null);
    }
  }

  async function submit() {
    setServerError(null);
    const payload = buildPayload(values);
    const parsed = createEventSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setStep(0);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const fields = body?.error?.fields as Record<string, string[]> | undefined;
        if (fields) {
          const mapped: Record<string, string> = {};
          for (const [k, v] of Object.entries(fields)) mapped[k] = v[0] ?? "Invalid value";
          setErrors(mapped);
        }
        setServerError(body?.error?.message ?? "Could not create event");
        return;
      }
      const id = body?.data?.event?.id as string | undefined;
      if (id) {
        router.push(`/dashboard/events/${id}`);
        router.refresh();
      } else {
        router.push("/dashboard/events");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map((label, i) => {
          const active = i === step;
          const done = i < step;
          return (
            <div key={label} className={cn("rounded-lg border px-3 py-3 text-sm", active ? "border-primary bg-primary/5" : done ? "border-border bg-muted/40" : "border-border bg-card")}>
              <p className={cn("text-xs font-medium", active ? "text-primary" : "text-muted-foreground")}>Step {i + 1}</p>
              <p className={cn("mt-1 font-medium", active ? "text-foreground" : "text-muted-foreground")}>{label}</p>
            </div>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{steps[step]}</CardTitle>
          <CardDescription>
            {step === 0 && "Basic details about your event."}
            {step === 1 && "When and where the event happens."}
            {step === 2 && "Organizer contact and event images."}
            {step === 3 && "Review your details before creating the event."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {step === 0 && (
            <>
              <Field label="Event name" error={errors.name} required>
                <Input value={values.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Pune Tech Meetup" />
              </Field>
              <Field label="Category" error={errors.category} required>
                <Select value={values.category} onValueChange={(v) => set("category", v ?? "")}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENT_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Description" error={errors.description} required>
                <Textarea value={values.description} onChange={(e) => set("description", e.target.value)} placeholder="What is this event about?" rows={5} />
              </Field>
            </>
          )}

          {step === 1 && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Date" error={errors.date} required>
                  <Input type="date" value={values.date} onChange={(e) => set("date", e.target.value)} />
                </Field>
                <Field label="Start time" error={errors.startTime || errors.startAt} required>
                  <Input type="time" value={values.startTime} onChange={(e) => set("startTime", e.target.value)} />
                </Field>
                <Field label="End time" error={errors.endTime || errors.endAt} required>
                  <Input type="time" value={values.endTime} onChange={(e) => set("endTime", e.target.value)} />
                </Field>
              </div>
              <Field label="Mode" error={errors.mode} required>
                <Select value={values.mode} onValueChange={(v) => set("mode", (v as "ONLINE" | "OFFLINE") ?? "OFFLINE")}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OFFLINE">Offline</SelectItem>
                    <SelectItem value="ONLINE">Online</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              {values.mode === "OFFLINE" ? (
                <Field label="Venue" error={errors.venue} required>
                  <Input value={values.venue} onChange={(e) => set("venue", e.target.value)} placeholder="Venue name and address" />
                </Field>
              ) : (
                <Field label="Online link" error={errors.onlineLink} required>
                  <Input value={values.onlineLink} onChange={(e) => set("onlineLink", e.target.value)} placeholder="https://..." />
                </Field>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <Field label="Organizer name" error={errors.organizerName} required>
                <Input value={values.organizerName} onChange={(e) => set("organizerName", e.target.value)} placeholder="Organizer or team name" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contact email" error={errors.contactEmail} required>
                  <Input type="email" value={values.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} placeholder="contact@example.com" />
                </Field>
                <Field label="Contact phone" error={errors.contactPhone} required>
                  <Input value={values.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} placeholder="+91 98765 43210" />
                </Field>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <ImageUpload
                  label="Banner image"
                  error={errors.bannerUrl}
                  previewUrl={values.bannerUrl}
                  loading={uploading === "banner"}
                  onFile={(f) => upload("banner", f)}
                  onClear={() => set("bannerUrl", "")}
                />
                <ImageUpload
                  label="Logo image"
                  error={errors.logoUrl}
                  previewUrl={values.logoUrl}
                  loading={uploading === "logo"}
                  onFile={(f) => upload("logo", f)}
                  onClear={() => set("logoUrl", "")}
                />
              </div>
            </>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <ReviewRow label="Name" value={values.name} />
              <ReviewRow label="Category" value={values.category} />
              <ReviewRow label="Description" value={values.description} />
              <ReviewRow label="When" value={`${values.date} ${values.startTime} – ${values.endTime}`} />
              <ReviewRow label="Mode" value={values.mode === "ONLINE" ? "Online" : "Offline"} />
              <ReviewRow label={values.mode === "ONLINE" ? "Online link" : "Venue"} value={values.mode === "ONLINE" ? values.onlineLink : values.venue} />
              <ReviewRow label="Organizer" value={values.organizerName} />
              <ReviewRow label="Contact email" value={values.contactEmail} />
              <ReviewRow label="Contact phone" value={values.contactPhone} />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Banner</p>
                  {values.bannerUrl ? <Image src={values.bannerUrl} alt="Banner preview" width={640} height={360} className="mt-2 h-28 w-full rounded-lg border object-cover" /> : <p className="mt-1 text-sm text-muted-foreground">No banner uploaded</p>}
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Logo</p>
                  {values.logoUrl ? <Image src={values.logoUrl} alt="Logo preview" width={128} height={128} className="mt-2 size-20 rounded-lg border object-cover" /> : <p className="mt-1 text-sm text-muted-foreground">No logo uploaded</p>}
                </div>
              </div>
              {serverError ? <p className="text-sm text-destructive" role="alert">{serverError}</p> : null}
            </div>
          )}

          {serverError && step !== 3 ? <p className="text-sm text-destructive" role="alert">{serverError}</p> : null}

          <div className="flex items-center justify-between gap-3 border-t pt-5">
            <Button type="button" variant="outline" onClick={back} disabled={step === 0 || submitting}>
              Back
            </Button>
            {step < steps.length - 1 ? (
              <Button type="button" onClick={next}>Continue</Button>
            ) : (
              <Button type="button" onClick={submit} disabled={submitting || uploading !== null}>
                {submitting ? "Creating..." : "Create event"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, error, required, children }: { label: string; error?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>
        {label} {required ? <span className="text-destructive">*</span> : null}
      </Label>
      {children}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 border-b border-border/60 pb-3 last:border-0 last:pb-0 sm:grid-cols-3">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground sm:col-span-2 whitespace-pre-wrap">{value || "—"}</p>
    </div>
  );
}

function ImageUpload({
  label,
  error,
  previewUrl,
  loading,
  onFile,
  onClear,
}: {
  label: string;
  error?: string;
  previewUrl: string;
  loading: boolean;
  onFile: (file: File) => void;
  onClear: () => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {previewUrl ? (
        <div className="space-y-2">
          <Image src={previewUrl} alt={`${label} preview`} width={640} height={360} className="h-32 w-full rounded-lg border object-cover" unoptimized />
          <Button type="button" variant="ghost" size="sm" onClick={onClear} disabled={loading}>Remove</Button>
        </div>
      ) : (
        <label className={cn("flex h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 px-4 text-center text-sm text-muted-foreground hover:bg-muted/40", loading && "pointer-events-none opacity-60")}>
          <span>{loading ? "Uploading..." : "Click to upload (JPG, PNG, WebP, max 2 MB)"}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={loading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFile(file);
              e.currentTarget.value = "";
            }}
          />
        </label>
      )}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  );
}
