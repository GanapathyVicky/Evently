"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/components/empty-state";
import { formatDateTime } from "@/src/lib/format";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type Participant = {
  id: string; registrationCode: string; fullName: string; email: string; phone: string | null;
  status: string; createdAt: string; ticketCategory: { id: string; name: string };
};
type Category = { id: string; name: string };
type Detail = Participant & { answers: Record<string, unknown> | null };
type Field = { key: string; label: string; type: string };

export function EventParticipants({ eventId }: { eventId: string }) {
  const [items, setItems] = useState<Participant[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [selected, setSelected] = useState<Detail | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => { const t = setTimeout(() => setDebouncedSearch(search), 350); return () => clearTimeout(t); }, [search]);
  const filterKey = `${debouncedSearch}|${categoryId}|${from}|${to}`;
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey);
    if (page !== 1) setPage(1);
  }

  useEffect(() => {
    (async () => {
      const [tRes, fRes] = await Promise.all([
        fetch(`/api/events/${eventId}/tickets`, { cache: "no-store" }),
        fetch(`/api/events/${eventId}/form-fields`, { cache: "no-store" }),
      ]);
      const tBody = await tRes.json().catch(() => null);
      const fBody = await fRes.json().catch(() => null);
      if (tRes.ok) setCategories((tBody?.data?.categories ?? []).map((c: {id:string;name:string}) => ({ id: c.id, name: c.name })));
      if (fRes.ok) setFields((fBody?.data?.fields ?? []).map((f: Field) => ({ key: f.key, label: f.label, type: f.type })));
    })();
  }, [eventId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true); setError(null);
      try {
        const sp = new URLSearchParams();
        if (debouncedSearch) sp.set("search", debouncedSearch);
        if (categoryId && categoryId !== "all") sp.set("ticketCategoryId", categoryId);
        if (from) sp.set("from", from);
        if (to) sp.set("to", to);
        sp.set("page", String(page));
        sp.set("pageSize", "20");
        const res = await fetch(`/api/events/${eventId}/participants?${sp.toString()}`, { cache: "no-store" });
        const body = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) { setError(body?.error?.message ?? "Failed to load participants"); return; }
        setItems(body?.data?.items ?? []);
        setTotal(body?.data?.total ?? 0);
        setTotalPages(body?.data?.totalPages ?? 1);
      } catch {
        if (!cancelled) setError("Failed to load participants");
      } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [eventId, debouncedSearch, categoryId, from, to, page, reload]);

  async function openDetail(id: string) {
    setDrawerOpen(true); setDetailLoading(true); setSelected(null);
    try {
      const res = await fetch(`/api/events/${eventId}/participants/${id}`, { cache: "no-store" });
      const body = await res.json().catch(() => null);
      if (res.ok) setSelected(body?.data?.registration ?? null);
    } finally { setDetailLoading(false); }
  }

  const exportHref = useMemo(() => {
    const sp = new URLSearchParams();
    if (debouncedSearch) sp.set("search", debouncedSearch);
    if (categoryId && categoryId !== "all") sp.set("ticketCategoryId", categoryId);
    if (from) sp.set("from", from);
    if (to) sp.set("to", to);
    const q = sp.toString();
    return `/api/events/${eventId}/participants/export${q ? `?${q}` : ""}`;
  }, [eventId, debouncedSearch, categoryId, from, to]);

  function renderAnswer(value: unknown) {
    if (value === null || value === undefined || value === "") return <span className="text-muted-foreground">?</span>;
    if (Array.isArray(value)) return value.length ? value.join("; ") : <span className="text-muted-foreground">?</span>;
    return String(value);
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>Participants</CardTitle>
          <CardDescription>Search, filter, and export registrations.</CardDescription>
        </div>
        <Button variant="outline" render={<a href={exportHref} />} nativeButton={false}>Export CSV</Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="p-search">Search</Label>
            <Input id="p-search" placeholder="Name, email, or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? "all")}>
              <SelectTrigger className="w-full"><SelectValue placeholder="All categories" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Date range</Label>
            <div className="grid grid-cols-2 gap-2">
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
            </div>
          </div>
        </div>

        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Could not load participants</AlertTitle>
            <AlertDescription>
              <p>{error}</p>
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setReload((n) => n + 1)}>Try again</Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {loading ? (
          <div className="space-y-2">{Array.from({length:5}).map((_,i)=><Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState title="No participants yet" description={debouncedSearch || categoryId !== "all" || from || to ? "No registrations match your filters." : "When people register for this event, they will appear here."} />
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {items.map((p) => (
                <button key={p.id} type="button" className="w-full rounded-lg border p-4 text-left transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => void openDetail(p.id)}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">{p.fullName}</p>
                      <p className="mt-1 text-sm text-muted-foreground break-words">{p.email}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">{p.ticketCategory.name}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <p><span className="block text-[11px] uppercase tracking-wide">Phone</span>{p.phone || "?"}</p>
                    <p><span className="block text-[11px] uppercase tracking-wide">Date</span>{formatDateTime(p.createdAt)}</p>
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-muted-foreground">{p.registrationCode}</p>
                </button>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Registration ID</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((p) => (
                    <TableRow key={p.id} className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" tabIndex={0} onClick={() => void openDetail(p.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); void openDetail(p.id); } }}>
                      <TableCell className="font-medium">{p.fullName}</TableCell>
                      <TableCell>{p.email}</TableCell>
                      <TableCell>{p.phone || "?"}</TableCell>
                      <TableCell>{p.ticketCategory.name}</TableCell>
                      <TableCell className="font-mono text-xs">{p.registrationCode}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(p.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">{total} registration{total === 1 ? "" : "s"}</p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
                <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</Button>
              </div>
            </div>
          </>
        )}
      </CardContent>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Participant details</SheetTitle>
            <SheetDescription>{selected?.registrationCode ?? "Registration details"}</SheetDescription>
          </SheetHeader>
          {detailLoading ? (
            <div className="space-y-3 px-4 pb-4">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : selected ? (
            <div className="space-y-4 px-4 pb-6">
              <div className="rounded-lg border p-4 space-y-3">
                <div><p className="text-xs text-muted-foreground">Name</p><p className="text-sm font-medium">{selected.fullName}</p></div>
                <div><p className="text-xs text-muted-foreground">Email</p><p className="text-sm break-words">{selected.email}</p></div>
                <div><p className="text-xs text-muted-foreground">Phone</p><p className="text-sm">{selected.phone || "?"}</p></div>
                <div><p className="text-xs text-muted-foreground">Ticket</p><p className="text-sm">{selected.ticketCategory.name}</p></div>
                <div><p className="text-xs text-muted-foreground">Registered at</p><p className="text-sm">{formatDateTime(selected.createdAt)}</p></div>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium text-foreground">Answers</p>
                <div className="space-y-3">
                  {fields.map((f) => (
                    <div key={f.key} className="rounded-lg border px-3 py-2">
                      <p className="text-xs text-muted-foreground">{f.label}</p>
                      <p className="mt-1 text-sm break-words">{renderAnswer(selected.answers?.[f.key])}</p>
                    </div>
                  ))}
                  {fields.length === 0 ? <p className="text-sm text-muted-foreground">No form fields.</p> : null}
                </div>
              </div>
            </div>
          ) : <p className="px-4 text-sm text-muted-foreground">Could not load participant.</p>}
        </SheetContent>
      </Sheet>
    </Card>
  );
}
