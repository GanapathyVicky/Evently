"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { formatDateTime } from "@/src/lib/format";

type Category = {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  _count: { registrations: number };
};

type Availability = {
  categories: { id: string; name: string; quantity: number; registered: number; remaining: number }[];
  totalRegistered: number;
  maxRegistrations: number | null;
  overallRemaining: number;
  state: string;
} | null;

type EventInfo = {
  id: string;
  name: string;
  endAt: string;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  maxRegistrations: number | null;
  registrationsClosed: boolean;
};

type CategoryDraft = { name: string; description: string; quantity: string };

function toLocalInputValue(value: string | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInputValue(value: string) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function EventTickets({ eventId }: { eventId: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [availability, setAvailability] = useState<Availability>(null);
  const [event, setEvent] = useState<EventInfo | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<CategoryDraft>({ name: "", description: "", quantity: "" });
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [adding, setAdding] = useState(false);
  const [addDraft, setAddDraft] = useState<CategoryDraft>({ name: "", description: "", quantity: "0" });
  const [addError, setAddError] = useState<string | null>(null);
  const [savingAdd, setSavingAdd] = useState(false);

  const [settings, setSettings] = useState({ registrationOpensAt: "", registrationClosesAt: "", maxRegistrations: "" });
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsWarning, setSettingsWarning] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${eventId}/tickets`, { cache: "no-store" });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to load tickets");
        return;
      }
      const cats = (body?.data?.categories ?? []) as Category[];
      const avail = (body?.data?.availability ?? null) as Availability;
      const ev = (body?.data?.event ?? null) as EventInfo | null;
      setCategories(cats);
      setAvailability(avail);
      setEvent(ev);
      if (ev) {
        setSettings({
          registrationOpensAt: toLocalInputValue(ev.registrationOpensAt),
          registrationClosesAt: toLocalInputValue(ev.registrationClosesAt),
          maxRegistrations: ev.maxRegistrations != null ? String(ev.maxRegistrations) : "",
        });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const run = async () => { await load(); };
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  function startEdit(cat: Category) {
    setEditingId(cat.id);
    setEditError(null);
    setEditDraft({ name: cat.name, description: cat.description ?? "", quantity: String(cat.quantity) });
  }

  async function saveEdit(ticketId: string) {
    setSavingEdit(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/events/${eventId}/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editDraft.name,
          description: editDraft.description,
          quantity: Number(editDraft.quantity),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setEditError(body?.error?.message ?? "Could not save category");
        return;
      }
      setEditingId(null);
      await load();
    } finally {
      setSavingEdit(false);
    }
  }

  async function removeCategory(ticketId: string) {
    if (!confirm("Delete this ticket category?")) return;
    setError(null);
    const res = await fetch(`/api/events/${eventId}/tickets/${ticketId}`, { method: "DELETE" });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      setError(body?.error?.message ?? "Could not delete category");
      return;
    }
    await load();
  }

  async function addCategory() {
    setSavingAdd(true);
    setAddError(null);
    try {
      const res = await fetch(`/api/events/${eventId}/tickets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addDraft.name,
          description: addDraft.description,
          quantity: Number(addDraft.quantity),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setAddError(body?.error?.message ?? "Could not add category");
        return;
      }
      setAdding(false);
      setAddDraft({ name: "", description: "", quantity: "0" });
      await load();
    } finally {
      setSavingAdd(false);
    }
  }

  async function saveSettings() {
    setSavingSettings(true);
    setSettingsError(null);
    setSettingsWarning(null);
    try {
      const res = await fetch(`/api/events/${eventId}/registration-settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationOpensAt: fromLocalInputValue(settings.registrationOpensAt),
          registrationClosesAt: fromLocalInputValue(settings.registrationClosesAt),
          maxRegistrations: settings.maxRegistrations === "" ? null : Number(settings.maxRegistrations),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setSettingsError(body?.error?.message ?? "Could not save settings");
        return;
      }
      setSettingsWarning(body?.data?.warning ?? null);
      await load();
    } finally {
      setSavingSettings(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    );
  }

  if (error && categories.length === 0) {
    return <p className="text-sm text-destructive" role="alert">{error}</p>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>Ticket categories</CardTitle>
            <CardDescription>Manage ticket types, quantities, and availability.</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {availability ? <Badge variant="outline">{availability.state.replaceAll("_", " ").toLowerCase()}</Badge> : null}
            <Button variant="outline" onClick={() => { setAdding((v) => !v); setAddError(null); }}>
              {adding ? "Cancel" : "Add category"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}

          {adding ? (
            <div className="rounded-lg border bg-muted/20 p-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2 sm:col-span-1">
                  <Label>Name</Label>
                  <Input value={addDraft.name} onChange={(e) => setAddDraft((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. VIP" />
                </div>
                <div className="space-y-2 sm:col-span-1">
                  <Label>Description (optional)</Label>
                  <Input value={addDraft.description} onChange={(e) => setAddDraft((p) => ({ ...p, description: e.target.value }))} placeholder="Short description" />
                </div>
                <div className="space-y-2 sm:col-span-1">
                  <Label>Quantity</Label>
                  <Input type="number" min={0} value={addDraft.quantity} onChange={(e) => setAddDraft((p) => ({ ...p, quantity: e.target.value }))} />
                </div>
              </div>
              {addError ? <p className="mt-3 text-sm text-destructive">{addError}</p> : null}
              <div className="mt-4 flex gap-2">
                <Button onClick={addCategory} disabled={savingAdd}>{savingAdd ? "Adding..." : "Save category"}</Button>
              </div>
            </div>
          ) : null}

          {categories.length === 0 ? (
            <EmptyState
              title="No ticket categories"
              description="Add a ticket category so people can register."
              action={<Button onClick={() => setAdding(true)}>Add category</Button>}
            />
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {categories.map((cat) => {
                  const registered = cat._count.registrations;
                  const remaining = Math.max(cat.quantity - registered, 0);
                  const editing = editingId === cat.id;
                  return (
                    <div key={cat.id} className="rounded-lg border p-4">
                      {editing ? (
                        <div className="space-y-3">
                          <div className="space-y-2">
                            <Label htmlFor={`cat-name-${cat.id}`}>Name</Label>
                            <Input id={`cat-name-${cat.id}`} value={editDraft.name} onChange={(e) => setEditDraft((p) => ({ ...p, name: e.target.value }))} />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`cat-desc-${cat.id}`}>Description (optional)</Label>
                            <Input id={`cat-desc-${cat.id}`} value={editDraft.description} onChange={(e) => setEditDraft((p) => ({ ...p, description: e.target.value }))} placeholder="Short description" />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`cat-qty-${cat.id}`}>Quantity</Label>
                            <Input id={`cat-qty-${cat.id}`} type="number" min={0} value={editDraft.quantity} onChange={(e) => setEditDraft((p) => ({ ...p, quantity: e.target.value }))} />
                          </div>
                          {editError ? <p className="text-sm text-destructive" role="alert">{editError}</p> : null}
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" onClick={() => saveEdit(cat.id)} disabled={savingEdit}>{savingEdit ? "Saving..." : "Save"}</Button>
                            <Button size="sm" variant="outline" onClick={() => { setEditingId(null); setEditError(null); }} disabled={savingEdit}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-medium text-foreground">{cat.name}</p>
                              {cat.description ? <p className="mt-1 text-sm text-muted-foreground">{cat.description}</p> : null}
                            </div>
                            <Badge variant="outline" className="shrink-0">{remaining} left</Badge>
                          </div>
                          <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                            <div className="rounded-md bg-muted/40 px-3 py-2">
                              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total</p>
                              <p className="mt-1 font-medium text-foreground">{cat.quantity}</p>
                            </div>
                            <div className="rounded-md bg-muted/40 px-3 py-2">
                              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Registered</p>
                              <p className="mt-1 font-medium text-foreground">{registered}</p>
                            </div>
                            <div className="rounded-md bg-muted/40 px-3 py-2">
                              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Remaining</p>
                              <p className="mt-1 font-medium text-foreground">{remaining}</p>
                            </div>
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={() => startEdit(cat)}>Edit</Button>
                            <Button size="sm" variant="ghost" onClick={() => removeCategory(cat.id)} disabled={registered > 0} title={registered > 0 ? "Cannot delete a category with registrations" : "Delete category"}>
                              Delete
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b text-muted-foreground">
                    <tr>
                      <th className="py-3 pr-4 font-medium">Category</th>
                      <th className="py-3 pr-4 font-medium">Quantity</th>
                      <th className="py-3 pr-4 font-medium">Registered</th>
                      <th className="py-3 pr-4 font-medium">Remaining</th>
                      <th className="py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {categories.map((cat) => {
                      const registered = cat._count.registrations;
                      const remaining = Math.max(cat.quantity - registered, 0);
                      const editing = editingId === cat.id;
                      return (
                        <tr key={cat.id} className="align-top">
                          <td className="py-3 pr-4">
                            {editing ? (
                              <div className="space-y-2">
                                <Input value={editDraft.name} onChange={(e) => setEditDraft((p) => ({ ...p, name: e.target.value }))} aria-label="Category name" />
                                <Input value={editDraft.description} onChange={(e) => setEditDraft((p) => ({ ...p, description: e.target.value }))} placeholder="Description (optional)" aria-label="Category description" />
                              </div>
                            ) : (
                              <div>
                                <p className="font-medium text-foreground">{cat.name}</p>
                                {cat.description ? <p className="mt-1 text-xs text-muted-foreground">{cat.description}</p> : null}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-4">
                            {editing ? (
                              <Input type="number" min={0} className="w-28" value={editDraft.quantity} onChange={(e) => setEditDraft((p) => ({ ...p, quantity: e.target.value }))} aria-label="Category quantity" />
                            ) : (
                              cat.quantity
                            )}
                          </td>
                          <td className="py-3 pr-4">{registered}</td>
                          <td className="py-3 pr-4">{remaining}</td>
                          <td className="py-3">
                            {editing ? (
                              <div className="flex flex-wrap gap-2">
                                <Button size="sm" onClick={() => saveEdit(cat.id)} disabled={savingEdit}>{savingEdit ? "Saving..." : "Save"}</Button>
                                <Button size="sm" variant="outline" onClick={() => { setEditingId(null); setEditError(null); }} disabled={savingEdit}>Cancel</Button>
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                <Button size="sm" variant="outline" onClick={() => startEdit(cat)}>Edit</Button>
                                <Button size="sm" variant="ghost" onClick={() => removeCategory(cat.id)} disabled={registered > 0} title={registered > 0 ? "Cannot delete a category with registrations" : "Delete category"}>
                                  Delete
                                </Button>
                              </div>
                            )}
                            {editing && editError ? <p className="mt-2 text-xs text-destructive" role="alert">{editError}</p> : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {availability ? (
            <p className="text-xs text-muted-foreground">
              Total registered: {availability.totalRegistered}
              {availability.maxRegistrations != null ? ` Â· Max registrations: ${availability.maxRegistrations}` : ""}
              {` Â· Overall remaining: ${availability.overallRemaining}`}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Registration settings</CardTitle>
          <CardDescription>Control when registration opens, closes, and the total limit. Times use your local input and are stored as UTC (displayed as IST).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Registration opens at (IST)</Label>
              <Input type="datetime-local" value={settings.registrationOpensAt} onChange={(e) => setSettings((p) => ({ ...p, registrationOpensAt: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Registration closes at (IST)</Label>
              <Input type="datetime-local" value={settings.registrationClosesAt} onChange={(e) => setSettings((p) => ({ ...p, registrationClosesAt: e.target.value }))} />
            </div>
          </div>
          <div className="max-w-xs space-y-2">
            <Label>Max registrations (total)</Label>
            <Input type="number" min={1} placeholder="No limit" value={settings.maxRegistrations} onChange={(e) => setSettings((p) => ({ ...p, maxRegistrations: e.target.value }))} />
          </div>
          {event ? <p className="text-xs text-muted-foreground">Event ends: {formatDateTime(event.endAt)} (IST). Registration close must be before this.</p> : null}
          {settingsError ? <p className="text-sm text-destructive" role="alert">{settingsError}</p> : null}
          {settingsWarning ? <p className="text-sm text-amber-700" role="status">{settingsWarning}</p> : null}
          <Button onClick={saveSettings} disabled={savingSettings}>{savingSettings ? "Saving..." : "Save settings"}</Button>
        </CardContent>
      </Card>
    </div>
  );
}
