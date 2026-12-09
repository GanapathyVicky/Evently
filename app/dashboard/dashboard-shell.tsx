"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutDashboard, Menu, PlusCircle } from "lucide-react";
import { LogoutButton } from "@/app/dashboard/logout-button";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/events", label: "My Events", icon: CalendarDays },
  { href: "/dashboard/events/new", label: "Create Event", icon: PlusCircle },
];

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
        E
      </div>
      <span className="text-base font-semibold tracking-tight text-foreground">Evently</span>
    </Link>
  );
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
      <p className="px-3 pb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        Workspace
      </p>
      {navItems.map((item) => {
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground",
            )}
          >
            <Icon className={cn("size-4 shrink-0", active ? "text-primary" : "")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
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

  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar lg:flex lg:flex-col">
          <div className="flex h-16 items-center px-5">
            <Brand />
          </div>
          <Separator className="bg-sidebar-border" />
          <NavLinks pathname={pathname} />
          <div className="mt-auto border-t border-sidebar-border px-4 py-4">
            <div className="flex items-center gap-3 rounded-lg bg-background/70 px-3 py-3">
              {logoUrl ? (
                <Image
                  src={logoUrl}
                  alt={`${orgName} logo`}
                  width={32}
                  height={32}
                  className="size-8 rounded-full border object-cover"
                />
              ) : (
                <div className="flex size-8 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                  {orgName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{orgName}</p>
                <p className="text-xs text-muted-foreground">Organization</p>
              </div>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b bg-background/90 px-4 backdrop-blur sm:px-6">
            <div className="flex items-center gap-3">
              <Sheet>
                <SheetTrigger render={<Button variant="outline" size="icon" className="lg:hidden" />} nativeButton>
                  <Menu className="size-4" />
                  <span className="sr-only">Open menu</span>
                </SheetTrigger>
                <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-0">
                  <SheetHeader className="border-b border-sidebar-border px-5 py-4">
                    <SheetTitle className="text-left">
                      <Brand />
                    </SheetTitle>
                  </SheetHeader>
                  <NavLinks pathname={pathname} />
                </SheetContent>
              </Sheet>
              <div className="min-w-0 lg:hidden">
                <p className="truncate text-sm font-semibold text-foreground">{orgName}</p>
              </div>
              <div className="hidden min-w-0 lg:block">
                <p className="text-sm text-muted-foreground">
                  Welcome back, <span className="font-medium text-foreground">{orgName}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-3 sm:flex">
                {logoUrl ? (
                  <Image
                    src={logoUrl}
                    alt={`${orgName} logo`}
                    width={36}
                    height={36}
                    className="size-9 rounded-full border object-cover"
                  />
                ) : (
                  <div className="flex size-9 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                    {orgName.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <LogoutButton />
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
