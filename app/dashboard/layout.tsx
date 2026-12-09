import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { DashboardShell } from "./dashboard-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardLayoutFallback />}>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </Suspense>
  );
}

function DashboardLayoutFallback() {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar lg:block" />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="h-16 border-b bg-background" />
          <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
            <div className="mx-auto max-w-6xl space-y-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

async function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const org = await prisma.organization.findUnique({
    where: { id: session.orgId },
    select: { name: true, logoUrl: true, isActive: true },
  });

  if (!org || !org.isActive) {
    redirect("/login");
  }

  return (
    <DashboardShell orgName={org.name} logoUrl={org.logoUrl}>
      {children}
    </DashboardShell>
  );
}
