"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { createEventSchema, type CreateEventInput } from "@/src/lib/validators/event";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

type EventDetail = {
  name: string;
  category: CreateEventInput["category"];
  description: string;
  startAt: string;
  endAt: string;
  mode: "ONLINE" | "OFFLINE";
  venue: string | null;
  onlineLink: string | null;
  organizerName: string;
  contactEmail: string;
  contactPhone: string | null;
  bannerUrl: string | null;
  logoUrl: string | null;
};

function toLocalInput(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EventDetailsEditor({ eventId, onSaved }: { eventId: string; onSaved?: () => void }) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const form = useForm<CreateEventInput>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      name: "",
      category: undefined,
      description: "",
      startAt: "",
      endAt: "",
      mode: "OFFLINE",
      venue: "",
      onlineLink: "",
      organizerName: "",
      contactEmail: "",
      contactPhone: "",
      bannerUrl: "",
      logoUrl: "",
    },
  });

  const mode = form.watch("mode");
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setError } = form;

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/events/${eventId}`, { cache: "no-store" });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error?.message ?? "Failed to load event");
      const e = body.data.event as EventDetail;
      reset({
        name: e.name,
        category: e.category,
        description: e.description,
        startAt: toLocalInput(e.startAt),
        endAt: toLocalInput(e.endAt),
        mode: e.mode,
        venue: e.venue ?? "",
        onlineLink: e.onlineLink ?? "",
        organizerName: e.organizerName,
        contactEmail: e.contactEmail,
        contactPhone: e.contactPhone ?? "",
        bannerUrl: e.bannerUrl ?? "",
        logoUrl: e.logoUrl ?? "",
      });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load event");
    } finally {
      setLoading(false);
    }
  }, [eventId, reset]);

  useEffect(() => { void load(); }, [load]);

  async function uploadImage(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error(body?.error?.message ?? "Image upload failed");
    return body.data.url as string;
  }

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      let bannerUrl = values.bannerUrl || "";
      let logoUrl = values.logoUrl || "";
      if (bannerFile) bannerUrl = await uploadImage(bannerFile);
      if (logoFile) logoUrl = await uploadImage(logoFile);

      const res = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, bannerUrl, logoUrl }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const fields = body?.error?.fields as Record<string, string[] | undefined> | undefined;
        if (fields) {
          for (const [key, messages] of Object.entries(fields)) {
            const msg = messages?.[0];
            if (msg) setError(key as keyof CreateEventInput, { message: msg });
          }
        }
        setServerError(body?.error?.message ?? "Could not save event details");
        return;
      }
      const e = body.data.event as EventDetail;
      reset({
        name: e.name,
        category: e.category,
        description: e.description,
        startAt: toLocalInput(e.startAt),
        endAt: toLocalInput(e.endAt),
        mode: e.mode,
        venue: e.venue ?? "",
        onlineLink: e.onlineLink ?? "",
        organizerName: e.organizerName,
        contactEmail: e.contactEmail,
        contactPhone: e.contactPhone ?? "",
        bannerUrl: e.bannerUrl ?? "",
        logoUrl: e.logoUrl ?? "",
      });
      setBannerFile(null);
      setLogoFile(null);
      toast.success("Event details saved.");
      onSaved?.();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not save event details");
    }
  });

  if (loading) return <Card><CardContent className="space-y-3 py-6"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-24 w-full" /></CardContent></Card>;
  if (loadError) return (
    <Alert variant="destructive">
      <AlertTitle>Could not load event details</AlertTitle>
      <AlertDescription className="mt-2">
        <p>{loadError}</p>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void load()}>Try again</Button>
      </AlertDescription>
    </Alert>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Event details</CardTitle>
        <CardDescription>Edit the same details you set when creating the event.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-6" onSubmit={onSubmit} noValidate>
          {serverError ? <Alert variant="destructive"><AlertTitle>Could not save changes</AlertTitle><AlertDescription>{serverError}</AlertDescription></Alert> : null}

          <div className="space-y-2">
            <Label htmlFor="name">Event name *</Label>
            <Input id="name" aria-invalid={!!errors.name} {...register("name")} />
            <FieldError message={errors.name?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category *</Label>
            <Input id="category" aria-invalid={!!errors.category} {...register("category")} />
            <FieldError message={errors.category?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea id="description" rows={5} aria-invalid={!!errors.description} {...register("description")} />
            <FieldError message={errors.description?.message} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="startAt">Start date & time *</Label>
              <Input id="startAt" type="datetime-local" aria-invalid={!!errors.startAt} {...register("startAt")} />
              <FieldError message={errors.startAt?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endAt">End date & time *</Label>
              <Input id="endAt" type="datetime-local" aria-invalid={!!errors.endAt} {...register("endAt")} />
              <FieldError message={errors.endAt?.message} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Mode *</Label>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["OFFLINE", "ONLINE"] as const).map((value) => (
                <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 text-sm ${mode === value ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "hover:bg-accent"}`}>
                  <input type="radio" value={value} {...register("mode")} className="mt-1" />
                  <span>
                    <span className="block font-medium text-foreground">{value === "OFFLINE" ? "In person" : "Online"}</span>
                    <span className="mt-1 block text-muted-foreground">{value === "OFFLINE" ? "The event happens at a venue." : "Attendees join via a link."}</span>
                  </span>
                </label>
              ))}
            </div>
            <FieldError message={errors.mode?.message} />
          </div>

          {mode === "OFFLINE" ? (
            <div className="space-y-2">
              <Label htmlFor="venue">Venue *</Label>
              <Input id="venue" aria-invalid={!!errors.venue} {...register("venue")} />
              <FieldError message={errors.venue?.message} />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="onlineLink">Online link *</Label>
              <Input id="onlineLink" type="url" aria-invalid={!!errors.onlineLink} {...register("onlineLink")} />
              <FieldError message={errors.onlineLink?.message} />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="organizerName">Organizer name *</Label>
              <Input id="organizerName" aria-invalid={!!errors.organizerName} {...register("organizerName")} />
              <FieldError message={errors.organizerName?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactEmail">Contact email *</Label>
              <Input id="contactEmail" type="email" aria-invalid={!!errors.contactEmail} {...register("contactEmail")} />
              <FieldError message={errors.contactEmail?.message} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contactPhone">Contact phone (optional)</Label>
            <Input id="contactPhone" aria-invalid={!!errors.contactPhone} {...register("contactPhone")} />
            <FieldError message={errors.contactPhone?.message} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="banner">Banner image (optional)</Label>
              <Input id="banner" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setBannerFile(e.target.files?.[0] ?? null)} />
              {form.watch("bannerUrl") ? <p className="text-xs text-muted-foreground break-all">Current: {form.watch("bannerUrl")}</p> : null}
              <FieldError message={errors.bannerUrl?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="logo">Logo image (optional)</Label>
              <Input id="logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} />
              {form.watch("logoUrl") ? <p className="text-xs text-muted-foreground break-all">Current: {form.watch("logoUrl")}</p> : null}
              <FieldError message={errors.logoUrl?.message} />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save changes"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive" role="alert">{message}</p>;
}
