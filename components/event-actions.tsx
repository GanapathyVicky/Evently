"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublishRules } from "@/src/lib/publish-check";

type Category = { id: string; name: string; quantity: number; registered: number; remaining: number };
type Stats = {
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  registrationsClosed: boolean;
  endAt: string;
  eventName: string;
  eventSlug: string;
  categories: Category[];
  formFields: { key: string; type: string }[];
};

type Props = { eventId: string; onChanged?: () => void };

export function EventActions({ eventId, onChanged }: Props) {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/events/${eventId}/stats`, { cache: "no-store" });
        const body = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) throw new Error(body?.error?.message ?? "Failed to load event actions");
        setStats(body.data as Stats);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load event actions");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [eventId, reload]);

  async function refresh() {
    setReload((n) => n + 1);
  }

  const rules = useMemo(() => {
    if (!stats) return [];
    return getPublishRules({ endAt: stats.endAt, ticketCategories: stats.categories, formFields: stats.formFields });
  }, [stats]);
  const canPublish = rules.length > 0 && rules.every((r) => r.ok);

  async function runAction(action: string, path: string, method: "POST" | "DELETE" = "POST") {
    setBusy(action);
    try {
      const res = await fetch(`/api/events/${eventId}${path}`, { method });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(body?.error?.message ?? "Action failed");
        return null;
      }
      await refresh();
      onChanged?.();
      return body.data as { event?: { slug: string; status: string } };
    } catch {
      toast.error("Action failed");
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function onPublish() {
    const data = await runAction("publish", "/publish");
    const slug = data?.event?.slug ?? stats?.eventSlug;
    if (slug) {
      const base = (process.env.NEXT_PUBLIC_APP_URL || window.location.origin).replace(/\/$/, "");
      setPublishedUrl(`${base}/event/${slug}`);
    }
    toast.success("Event published.");
  }

  async function onDelete() {
    const data = await runAction("delete", "", "DELETE");
    if (data) {
      toast.success("Event deleted.");
      router.push("/dashboard/events");
      router.refresh();
    }
  }

  async function copyUrl() {
    if (!publishedUrl) return;
    try {
      await navigator.clipboard.writeText(publishedUrl);
      toast.success("Public URL copied.");
    } catch {
      toast.error("Could not copy URL");
    }
  }

  if (loading) return <Card><CardContent className="py-6"><Skeleton className="h-40 w-full" /></CardContent></Card>;
  if (error || !stats) return (
    <Alert variant="destructive">
      <AlertTitle>Could not load actions</AlertTitle>
      <AlertDescription className="mt-2">
        <p>{error ?? "Failed to load event actions"}</p>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void refresh()}>Try again</Button>
      </AlertDescription>
    </Alert>
  );

  const isPublished = stats.status === "PUBLISHED";
  const isDraft = stats.status === "DRAFT";
  const isCancelled = stats.status === "CANCELLED";
  const closed = stats.registrationsClosed;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Actions</CardTitle>
          <CardDescription>Manage this event?s public status and registrations.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {isDraft && !isCancelled ? (
            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-foreground">Ready to publish</p>
                  <p className="text-sm text-muted-foreground">All checks must pass before publishing.</p>
                </div>
                <Badge variant={canPublish ? "default" : "secondary"}>{canPublish ? "Ready" : "Needs fixes"}</Badge>
              </div>
              <ul className="space-y-2">
                {rules.map((rule) => (
                  <li key={rule.key} className="flex items-start gap-2 text-sm">
                    <span className={rule.ok ? "mt-0.5 text-emerald-600" : "mt-0.5 text-destructive"} aria-hidden="true">{rule.ok ? "?" : "?"}</span>
                    <span className={rule.ok ? "text-foreground" : "text-muted-foreground"}>
                      {rule.label}
                      {!rule.ok ? (
                        <> {" "}
                          <Link href={`?tab=${rule.fixTab}`} className="underline underline-offset-4">
                            Fix in {rule.fixTab === "details" ? "Details" : rule.fixTab === "tickets" ? "Tickets" : "Registration Form"}
                          </Link>
                        </>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
              <Button onClick={() => void onPublish()} disabled={!canPublish || busy !== null}>
                {busy === "publish" ? "Publishing..." : "Publish event"}
              </Button>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {isPublished && !closed ? (
              <>
                <Button variant="outline" onClick={() => void runAction("unpublish", "/unpublish").then((d) => { if (d) toast.success("Event unpublished."); })} disabled={busy !== null}>
                  {busy === "unpublish" ? "Unpublishing..." : "Unpublish"}
                </Button>
                <Button variant="outline" onClick={() => void runAction("close", "/close-registrations").then((d) => { if (d) toast.success("Registrations closed."); })} disabled={busy !== null}>
                  {busy === "close" ? "Closing..." : "Close registrations"}
                </Button>
              </>
            ) : null}

            {closed && !isCancelled ? (
              <Button variant="outline" onClick={() => void runAction("reopen", "/reopen-registrations").then((d) => { if (d) toast.success("Registrations reopened."); })} disabled={busy !== null}>
                {busy === "reopen" ? "Reopening..." : "Reopen registrations"}
              </Button>
            ) : null}

            {!isCancelled ? (
              <Button variant="outline" onClick={() => void runAction("cancel", "/cancel").then((d) => { if (d) toast.success("Event cancelled."); })} disabled={busy !== null}>
                {busy === "cancel" ? "Cancelling..." : "Cancel event"}
              </Button>
            ) : null}

            <Button variant="destructive" onClick={() => setConfirmDelete(true)} disabled={busy !== null}>Delete event</Button>
          </div>

          {isCancelled ? <p className="text-sm text-muted-foreground">This event is cancelled. You can still delete it.</p> : null}
        </CardContent>
      </Card>

      <Dialog open={!!publishedUrl} onOpenChange={(open) => { if (!open) setPublishedUrl(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your event is live</DialogTitle>
            <DialogDescription>Share this public URL with attendees.</DialogDescription>
          </DialogHeader>
          <div className="rounded-md border bg-muted/30 px-3 py-2 text-sm break-all">{publishedUrl}</div>
          <DialogFooter>
            <Button variant="outline" onClick={() => void copyUrl()}>Copy URL</Button>
            {publishedUrl ? <Button nativeButton={false} render={<a href={publishedUrl} target="_blank" rel="noreferrer noopener" />}>Open</Button> : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this event?</DialogTitle>
            <DialogDescription>This permanently deletes the event, its tickets, form, page content, and registrations. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(false)} disabled={busy === "delete"}>Cancel</Button>
            <Button variant="destructive" onClick={() => void onDelete()} disabled={busy === "delete"}>{busy === "delete" ? "Deleting..." : "Delete event"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
