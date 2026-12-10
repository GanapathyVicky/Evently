"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function EventsFilters({ currentStatus, currentSearch }: { currentStatus: string; currentSearch: string }) {
  const router = useRouter();
  const [search, setSearch] = useState(currentSearch);
  const [status, setStatus] = useState(currentStatus);

  function apply(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (status && status !== "ALL") params.set("status", status);
    const q = params.toString();
    router.push(q ? `/dashboard/events?${q}` : "/dashboard/events");
  }

  return (
    <form className="flex flex-col gap-3 sm:flex-row" onSubmit={apply}>
      <div className="w-full sm:max-w-xs">
        <label htmlFor="events-search" className="sr-only">Search events</label>
        <Input id="events-search" name="search" placeholder="Search events..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="w-full sm:w-44">
        <label htmlFor="events-status" className="sr-only">Status</label>
        <Select value={status} onValueChange={(v) => setStatus(v ?? "ALL")}>
          <SelectTrigger id="events-status" className="w-full" aria-label="Filter by status">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="PUBLISHED">Published</SelectItem>
            <SelectItem value="CLOSED">Closed</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" variant="outline" className="sm:self-end">Filter</Button>
      {(currentSearch || (currentStatus && currentStatus !== "ALL")) ? (
        <Button type="button" variant="ghost" onClick={() => { setSearch(""); setStatus("ALL"); router.push("/dashboard/events"); }}>
          Clear
        </Button>
      ) : null}
    </form>
  );
}
