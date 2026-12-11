"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarDays, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen, PlusCircle } from "lucide-react";
import { LogoutButton } from "@/app/dashboard/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/events", label: "My Events", icon: CalendarDays },
  { href: "/dashboard/events/new", label: "Create Event", icon: PlusCircle },
];

function Brand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm">
        E
      </div>
      {!collapsed ? (
        <div className="min-w-0">
          <span className="block truncate text-base font-semibold tracking-tight text-foreground">Evently</span>
          <span className="block truncate text-[11px] text-muted-foreground">Event platform</span>
        </div>
      ) : null}
    </Link>
  );
}

function NavLinks({ pathname, onNavigate, collapsed = false }: { pathname: string; onNavigate?: () => void; collapsed?: boolean }) {
  return (
    <nav className={cn("flex flex-1 flex-col gap-1 py-4", collapsed ? "px-2" : "px-3")}>
      {!collapsed ? (
        <p className="px-3 pb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Workspace
        </p>
      ) : null}
      {navItems.map((item) => {
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : item.href === "/dashboard/events"
              ? pathname === "/dashboard/events" || (pathname.startsWith("/dashboard/events/") && !pathname.startsWith("/dashboard/events/new"))
              : pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={cn(
              "flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors",
              collapsed ? "justify-center px-2" : "gap-3 px-3",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm ring-1 ring-sidebar-border"
                : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground",
            )}
          >
            <Icon className={cn("size-4 shrink-0", active ? "text-primary" : "")} />
            {!collapsed ? item.label : <span className="sr-only">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function OrgAvatar({ orgName, logoUrl, size = "md" }: { orgName: string; logoUrl: string | null; size?: "sm" | "md" }) {
  const cls = size === "sm" ? "size-9 text-sm" : "size-10 text-sm";
  if (logoUrl) {
    return (
      <Image
        src={logoUrl}
        alt={`${orgName} logo`}
        width={40}
        height={40}
        className={cn(cls, "shrink-0 rounded-full border border-border object-cover bg-card")}
      />
    );
  }
  return (
    <div className={cn(cls, "flex shrink-0 items-center justify-center rounded-full bg-primary/12 font-semibold text-primary ring-1 ring-primary/15")}>
      {orgName.charAt(0).toUpperCase()}
    </div>
  );
}

export function DashboardShell({
  orgName,
  logoUrl,
  children,
}: {
  orgName: string;
  logoUrl: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen">
        <aside className={cn("hidden shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex lg:flex-col", collapsed ? "w-[72px]" : "w-64")}>
          <div className={cn("flex h-[72px] items-center border-b border-sidebar-border", collapsed ? "justify-center px-2" : "px-5")}>
            <Brand collapsed={collapsed} />
          </div>
          <NavLinks pathname={pathname} collapsed={collapsed} />
          <div className="mt-auto border-t border-sidebar-border p-3">
            <div className={cn("flex items-center rounded-xl bg-background/70 py-2.5 ring-1 ring-sidebar-border/70", collapsed ? "justify-center px-2" : "gap-3 px-3")}>
              <OrgAvatar orgName={orgName} logoUrl={logoUrl} size="sm" />
              {!collapsed ? (
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{orgName}</p>
                  <p className="text-xs text-muted-foreground">Organization</p>
                </div>
              ) : null}
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md">
            <div className="flex h-[72px] items-center justify-between gap-4 px-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                  <SheetTrigger render={<Button variant="outline" size="icon" className="shrink-0 lg:hidden" />} nativeButton>
                    <Menu className="size-5" />
                    <span className="sr-only">Open menu</span>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-0">
                    <SheetHeader className="border-b border-sidebar-border px-5 py-4">
                      <SheetTitle className="text-left">
                        <Brand collapsed={false} />
                      </SheetTitle>
                    </SheetHeader>
                    <NavLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
                  </SheetContent>
                </Sheet>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="hidden shrink-0 lg:inline-flex"
                  onClick={() => setCollapsed((v) => !v)}
                  aria-label={collapsed ? "Open sidebar" : "Close sidebar"}
                  title={collapsed ? "Open sidebar" : "Close sidebar"}
                >
                  {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
                </Button>

                <div className="hidden h-8 w-px bg-border sm:block" />

                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground sm:text-sm">Welcome back</p>
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">{orgName}</h2>
                    <span className="hidden rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary sm:inline-flex">
                      Org
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <ThemeToggle />

                <div className="hidden items-center gap-3 rounded-full border bg-card/70 py-1.5 pl-1.5 pr-3 shadow-sm md:flex">
                  <OrgAvatar orgName={orgName} logoUrl={logoUrl} size="sm" />
                  <div className="min-w-0 max-w-[160px]">
                    <p className="truncate text-sm font-medium leading-none text-foreground">{orgName}</p>
                    <p className="mt-1 text-[11px] leading-none text-muted-foreground">Organizer workspace</p>
                  </div>
                </div>

                <div className="md:hidden">
                  <OrgAvatar orgName={orgName} logoUrl={logoUrl} size="sm" />
                </div>

                <Separator orientation="vertical" className="hidden h-8 sm:block" />
                <LogoutButton />
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}