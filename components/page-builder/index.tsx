"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Monitor, Tablet, Smartphone, ExternalLink, Plus, ChevronUp, ChevronDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PageRenderer, RegistrationAvailability } from "@/src/components/page-renderer";
import { eventFontVariables } from "@/src/components/page-renderer/fonts";
import {
  SECTION_TYPES,
  parseSectionContent,
  parseEventTheme,
  type EventTheme,
  type PageSectionRecord,
  type SectionTypeValue,
  type AboutContent,
  type ScheduleContent,
  type SpeakersContent,
  type SponsorsContent,
  type VenueContent,
  type FaqContent,
  type ContactContent,
} from "@/src/lib/validators/sections";
import { AboutEditor } from "./editors/about-editor";
import { ScheduleEditor } from "./editors/schedule-editor";
import { SpeakersEditor } from "./editors/speakers-editor";
import { SponsorsEditor } from "./editors/sponsors-editor";
import { VenueEditor } from "./editors/venue-editor";
import { FaqEditor } from "./editors/faq-editor";
import { ContactEditor } from "./editors/contact-editor";

type PageData = {
  event: {
    id: string; name: string; slug: string; description: string; category: string; startAt: string; endAt: string;
    mode: "ONLINE" | "OFFLINE"; venue: string | null; onlineLink: string | null; organizerName: string;
    contactEmail: string; contactPhone: string | null; bannerUrl: string | null; logoUrl: string | null; status: string;
    organization: { name: string; logoUrl: string | null }; theme: unknown;
  };
  theme: EventTheme;
  sections: PageSectionRecord[];
};

type BuilderSection = Omit<PageSectionRecord, "id"> & { id: string; clientId: string };

const FONTS = ["Inter", "Poppins", "Playfair Display", "Roboto Slab"] as const;
const SINGLETON_TYPES = new Set<SectionTypeValue>(["ABOUT", "VENUE", "CONTACT"]);

function uid() { return Math.random().toString(36).slice(2, 10); }

function defaultContent(type: SectionTypeValue) {
  return parseSectionContent(type, {});
}

function toBuilderSections(sections: PageSectionRecord[]): BuilderSection[] {
  return sections.slice().sort((a, b) => a.position - b.position).map((s) => ({
    ...s,
    clientId: uid(),
    content: parseSectionContent(s.type, s.content),
  }));
}

function sectionLabel(type: SectionTypeValue) {
  return type.charAt(0) + type.slice(1).toLowerCase();
}

const previewAvailability = {
  categories: [{ id: "p1", name: "General", quantity: 100, registered: 0, remaining: 100 }],
  totalRegistered: 0,
  maxRegistrations: null,
  overallRemaining: 100,
  state: "OPEN" as const,
};

export function PageBuilder({ eventId }: { eventId: string }) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [data, setData] = useState<PageData | null>(null);
  const [theme, setTheme] = useState<EventTheme>(parseEventTheme({}));
  const [bannerUrl, setBannerUrl] = useState<string>("");
  const [sections, setSections] = useState<BuilderSection[]>([]);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [previewWidth, setPreviewWidth] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [mobileTab, setMobileTab] = useState("edit");

  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(`/api/events/${eventId}/page`, { cache: "no-store" });
        const body = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) { setLoadError(body?.error?.message ?? "Failed to load page builder"); return; }
        const next = body?.data as PageData;
        setData(next);
        setTheme(parseEventTheme(next.theme));
        setBannerUrl(next.event.bannerUrl ?? "");
        const built = toBuilderSections(next.sections ?? []);
        setSections(built);
        setSavedSnapshot(JSON.stringify({ theme: parseEventTheme(next.theme), bannerUrl: next.event.bannerUrl ?? "", sections: built.map(stripClient) }));
      } catch {
        if (!cancelled) setLoadError("Failed to load page builder");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [eventId, reload]);

  function stripClient(s: BuilderSection) {
    const { clientId, ...rest } = s;
    void clientId;
    return rest;
  }

  const snapshot = useMemo(() => JSON.stringify({ theme, bannerUrl, sections: sections.map(stripClient) }), [theme, bannerUrl, sections]);
  const dirty = savedSnapshot !== "" && snapshot !== savedSnapshot;

  function updateSection(clientId: string, patch: Partial<BuilderSection>) {
    setSections((prev) => prev.map((s) => s.clientId === clientId ? { ...s, ...patch } : s));
  }

  function updateSectionContent<T>(clientId: string, content: T) {
    setSections((prev) => prev.map((s) => s.clientId === clientId ? { ...s, content } : s));
  }

  function moveSection(clientId: string, dir: -1 | 1) {
    setSections((prev) => {
      const idx = prev.findIndex((s) => s.clientId === clientId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = prev.slice();
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next.map((s, i) => ({ ...s, position: i }));
    });
  }

  function removeSection(clientId: string) {
    setSections((prev) => prev.filter((s) => s.clientId !== clientId).map((s, i) => ({ ...s, position: i })));
  }

  function addSection(type: SectionTypeValue) {
    if (SINGLETON_TYPES.has(type) && sections.some((s) => s.type === type)) {
      toast.error(`${sectionLabel(type)} section already exists`);
      return;
    }
    setSections((prev) => [...prev, {
      id: "",
      clientId: uid(),
      type,
      title: sectionLabel(type),
      content: defaultContent(type),
      position: prev.length,
      enabled: true,
    }]);
  }

  async function uploadImage(file: File, folder = "evently/events") {
    const formData = new FormData();
    formData.set("file", file);
    formData.set("folder", folder);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error(body?.error?.message ?? "Upload failed");
    return body?.data?.url as string;
  }

  async function onBannerChange(file: File | null) {
    if (!file) return;
    setUploading("banner");
    try {
      const url = await uploadImage(file);
      setBannerUrl(url);
      toast.success("Banner uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  }

  async function save() {
    setSaving(true);
    try {
      const payload = {
        theme,
        bannerUrl: bannerUrl || "",
        sections: sections.map((s, i) => ({
          type: s.type,
          title: s.title,
          enabled: s.enabled,
          position: i,
          content: s.content,
        })),
      };
      const res = await fetch(`/api/events/${eventId}/page`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const body = await res.json().catch(() => null);
      if (!res.ok) { toast.error(body?.error?.message ?? "Could not save page"); return; }
      const next = body?.data as PageData;
      setData(next);
      setTheme(parseEventTheme(next.theme));
      setBannerUrl(next.event.bannerUrl ?? "");
      const built = toBuilderSections(next.sections ?? []);
      setSections(built);
      setSavedSnapshot(JSON.stringify({ theme: parseEventTheme(next.theme), bannerUrl: next.event.bannerUrl ?? "", sections: built.map(stripClient) }));
      toast.success("Landing page saved");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="space-y-4"><Skeleton className="h-10 w-56" /><Skeleton className="h-[520px] rounded-xl" /></div>;
  if (loadError || !data) return (
    <Alert variant="destructive">
      <AlertTitle>Could not load page builder</AlertTitle>
      <AlertDescription>
        <p>{loadError ?? "Failed to load page builder"}</p>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setReload((n) => n + 1)}>Try again</Button>
      </AlertDescription>
    </Alert>
  );

  const previewEvent = {
    ...data.event,
    startAt: new Date(data.event.startAt),
    endAt: new Date(data.event.endAt),
    bannerUrl: bannerUrl || null,
    description: data.event.description,
    theme,
  };

  const editor = (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Theme and hero content for the public landing page.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Template</Label>
              <Select value={theme.template} onValueChange={(v) => setTheme((t) => ({ ...t, template: v ?? "modern" }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="modern">Modern</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Font</Label>
              <Select value={theme.fontFamily} onValueChange={(v) => setTheme((t) => ({ ...t, fontFamily: v ?? "Inter" }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FONTS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Primary color</Label>
            <div className="flex items-center gap-3">
              <Input type="color" value={theme.primaryColor} onChange={(e) => setTheme((t) => ({ ...t, primaryColor: e.target.value }))} className="h-10 w-16 p-1" />
              <Input value={theme.primaryColor} onChange={(e) => setTheme((t) => ({ ...t, primaryColor: e.target.value }))} placeholder="#0f766e" />
            </div>
          </div>
          <div className="space-y-2"><Label>Hero headline</Label><Input value={theme.heroHeadline} onChange={(e) => setTheme((t) => ({ ...t, heroHeadline: e.target.value }))} placeholder={data.event.name} /></div>
          <div className="space-y-2"><Label>Hero subtitle</Label><Textarea rows={3} value={theme.heroSubtitle} onChange={(e) => setTheme((t) => ({ ...t, heroSubtitle: e.target.value }))} placeholder={data.event.description.slice(0, 120)} /></div>
          <div className="space-y-2">
            <Label>Banner image</Label>
            <div className="flex flex-wrap items-center gap-3">
              <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void onBannerChange(e.target.files?.[0] ?? null)} disabled={uploading === "banner"} />
              {bannerUrl ? <Button type="button" variant="outline" size="sm" onClick={() => setBannerUrl("")}>Remove</Button> : null}
              {uploading === "banner" ? <span className="text-xs text-muted-foreground">Uploading...</span> : null}
            </div>
            {bannerUrl ? <img src={bannerUrl} alt="Banner preview" className="mt-2 h-32 w-full max-w-md rounded-lg border object-cover" /> : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Sections</CardTitle>
            <CardDescription>Enable, reorder, edit, or remove landing page sections.</CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="sm" />} nativeButton><Plus className="size-4" />Add section</DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {SECTION_TYPES.map((type) => {
                const disabled = SINGLETON_TYPES.has(type) && sections.some((s) => s.type === type);
                return <DropdownMenuItem key={type} disabled={disabled} onClick={() => addSection(type)}>{sectionLabel(type)}</DropdownMenuItem>;
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </CardHeader>
        <CardContent className="space-y-3">
          {sections.length === 0 ? <p className="text-sm text-muted-foreground">No sections yet. Add one to start building the page.</p> : null}
          {sections.map((section, index) => (
            <SectionEditorCard
              key={section.clientId}
              section={section}
              index={index}
              total={sections.length}
              onMove={(dir) => moveSection(section.clientId, dir)}
              onRemove={() => removeSection(section.clientId)}
              onToggle={(enabled) => updateSection(section.clientId, { enabled })}
              onTitle={(title) => updateSection(section.clientId, { title })}
              onContent={(content) => updateSectionContent(section.clientId, content)}
              onUpload={uploadImage}
            />
          ))}
        </CardContent>
      </Card>
    </div>
  );

  const preview = (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-foreground">Live preview</p>
        <div className="flex items-center gap-1 rounded-lg border bg-card p-1">
          <Button type="button" variant={previewWidth === "desktop" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setPreviewWidth("desktop")} aria-label="Desktop"><Monitor className="size-4" /></Button>
          <Button type="button" variant={previewWidth === "tablet" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setPreviewWidth("tablet")} aria-label="Tablet"><Tablet className="size-4" /></Button>
          <Button type="button" variant={previewWidth === "mobile" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setPreviewWidth("mobile")} aria-label="Mobile"><Smartphone className="size-4" /></Button>
        </div>
      </div>
      <div className="max-h-[75vh] overflow-auto rounded-xl border bg-muted/30 p-2 sm:p-3">
        <div className="mx-auto w-full overflow-hidden rounded-lg border bg-background shadow-sm transition-all" style={{ maxWidth: previewWidth === "mobile" ? "390px" : previewWidth === "tablet" ? "768px" : "100%" }}>
          <div className={eventFontVariables}>
            <PageRenderer
              event={previewEvent as never}
              sections={sections as unknown as PageSectionRecord[]}
              theme={theme}
              registrationSlot={<RegistrationAvailability availability={previewAvailability} />}
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Build the public landing page for this event.</p>
          {dirty ? <p className="mt-1 text-xs font-medium text-amber-700">Unsaved changes</p> : <p className="mt-1 text-xs text-muted-foreground">All changes saved</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" render={<a href={`/dashboard/events/${eventId}/preview`} target="_blank" rel="noreferrer" />} nativeButton={false}>
            <ExternalLink className="size-4" />Preview
          </Button>
          <Button onClick={save} disabled={saving || !dirty}>{saving ? "Saving..." : "Save page"}</Button>
        </div>
      </div>

      <div className="lg:hidden">
        <Tabs value={mobileTab} onValueChange={setMobileTab}>
          <TabsList><TabsTrigger value="edit">Edit</TabsTrigger><TabsTrigger value="preview">Preview</TabsTrigger></TabsList>
          <TabsContent value="edit" className="pt-4">{editor}</TabsContent>
          <TabsContent value="preview" className="pt-4">{preview}</TabsContent>
        </Tabs>
      </div>

      <div className="hidden gap-6 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="min-w-0">{editor}</div>
        <div className="min-w-0">{preview}</div>
      </div>
    </div>
  );
}

function SectionEditorCard({
  section, index, total, onMove, onRemove, onToggle, onTitle, onContent, onUpload,
}: {
  section: BuilderSection;
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onToggle: (enabled: boolean) => void;
  onTitle: (title: string) => void;
  onContent: (content: unknown) => void;
  onUpload: (file: File) => Promise<string>;
}) {
  return (
    <div className="rounded-xl border bg-card">
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{sectionLabel(section.type)}</Badge>
            {!section.enabled ? <Badge variant="secondary">hidden</Badge> : null}
          </div>
          <Input value={section.title} onChange={(e) => onTitle(e.target.value)} placeholder="Section title" />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 pr-1">
            <span className="text-xs text-muted-foreground">Enabled</span>
            <Switch checked={section.enabled} onCheckedChange={(v) => onToggle(!!v)} />
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up"><ChevronUp className="size-4" /></Button>
          <Button type="button" variant="ghost" size="icon" onClick={() => onMove(1)} disabled={index === total - 1} aria-label="Move down"><ChevronDown className="size-4" /></Button>
          <Button type="button" variant="ghost" size="icon" onClick={onRemove} aria-label="Delete section"><Trash2 className="size-4" /></Button>
        </div>
      </div>
      <div className="p-4">
        {section.type === "ABOUT" && <AboutEditor value={section.content as AboutContent} onChange={onContent} />}
        {section.type === "SCHEDULE" && <ScheduleEditor value={section.content as ScheduleContent} onChange={onContent} />}
        {section.type === "SPEAKERS" && <SpeakersEditor value={section.content as SpeakersContent} onChange={onContent} onUpload={onUpload} />}
        {section.type === "SPONSORS" && <SponsorsEditor value={section.content as SponsorsContent} onChange={onContent} onUpload={onUpload} />}
        {section.type === "VENUE" && <VenueEditor value={section.content as VenueContent} onChange={onContent} />}
        {section.type === "FAQ" && <FaqEditor value={section.content as FaqContent} onChange={onContent} />}
        {section.type === "CONTACT" && <ContactEditor value={section.content as ContactContent} onChange={onContent} />}
      </div>
    </div>
  );
}

