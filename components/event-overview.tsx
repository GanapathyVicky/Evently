"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type CategoryStat = { id: string; name: string; quantity: number; registered: number; remaining: number };
type Stats = {
  totalRegistrations: number;
  overallRemaining: number;
  maxRegistrations: number | null;
  status: string;
  categories: CategoryStat[];
};

export function EventOverview({ eventId }: { eventId: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
        if (!res.ok) { setError(body?.error?.message ?? "Failed to load stats"); return; }
        setStats(body?.data ?? null);
      } catch {
        if (!cancelled) setError("Failed to load stats");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [eventId, reload]);

  if (loading) return <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28 rounded-xl"/><Skeleton className="h-28 rounded-xl"/><Skeleton className="h-28 rounded-xl"/></div><Skeleton className="h-56 rounded-xl"/></div>;
  if (error || !stats) return (
    <Alert variant="destructive">
      <AlertTitle>Could not load overview</AlertTitle>
      <AlertDescription className="mt-2">
        <p>{error ?? "Failed to load stats"}</p>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setReload((n) => n + 1)}>Try again</Button>
      </AlertDescription>
    </Alert>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total registrations" value={stats.totalRegistrations} hint="Confirmed registrations" />
        <StatCard label="Seats remaining" value={stats.overallRemaining} hint={stats.maxRegistrations != null ? `of ${stats.maxRegistrations} max` : "Across all categories"} />
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Status</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Badge variant={stats.status === "PUBLISHED" ? "default" : stats.status === "CANCELLED" ? "destructive" : "secondary"}>
                {stats.status.toLowerCase()}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-xs text-muted-foreground">Current event status</p></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ticket categories</CardTitle>
          <CardDescription>Registration progress by category.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {stats.categories.length === 0 ? <p className="text-sm text-muted-foreground">No ticket categories.</p> : stats.categories.map((cat) => {
            const pct = cat.quantity > 0 ? Math.min(100, Math.round((cat.registered / cat.quantity) * 100)) : 0;
            return (
              <div key={cat.id} className="space-y-2">
                <div className="flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">{cat.registered} registered / {cat.quantity} total ? {cat.remaining} remaining</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{pct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuenow={cat.registered} aria-valuemin={0} aria-valuemax={cat.quantity} aria-label={`${cat.name} registrations`}>
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
