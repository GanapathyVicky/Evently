"use client";

import { useState } from "react";
import { Monitor, Tablet, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";

type Mode = "desktop" | "tablet" | "mobile";

export function PreviewFrame({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("desktop");

  return (
    <div className="space-y-3">
      <div className="sticky top-[53px] z-40 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <p className="text-sm font-medium text-foreground">Preview mode</p>
          <div className="flex items-center gap-1 rounded-lg border bg-card p-1">
            <Button type="button" variant={mode === "desktop" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("desktop")} aria-label="Desktop view"><Monitor className="size-4" /></Button>
            <Button type="button" variant={mode === "tablet" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("tablet")} aria-label="Tablet view"><Tablet className="size-4" /></Button>
            <Button type="button" variant={mode === "mobile" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("mobile")} aria-label="Mobile view"><Smartphone className="size-4" /></Button>
          </div>
        </div>
      </div>

      <div className="px-3 pb-6 sm:px-4">
        <div className="mx-auto w-full overflow-x-auto rounded-xl border bg-muted/30 p-2 sm:p-3">
          <div
            className="mx-auto overflow-hidden rounded-lg border bg-background shadow-sm transition-all"
            style={{ maxWidth: mode === "mobile" ? "390px" : mode === "tablet" ? "768px" : "100%" }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}