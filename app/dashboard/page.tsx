import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireOrg } from "@/src/lib/auth";
import { LogoutButton } from "./logout-button";

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-500">Evently</p>
        <Suspense fallback={<DashboardFallback />}>
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  );
}

function DashboardFallback() {
  return (
    <div className="mt-4 animate-pulse">
      <div className="mx-auto h-8 w-48 rounded bg-zinc-200" />
      <div className="mx-auto mt-3 h-4 w-32 rounded bg-zinc-100" />
      <div className="mt-8 flex justify-center">
        <div className="h-11 w-28 rounded-full bg-zinc-100" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  let org;
  try {
    org = await requireOrg();
  } catch {
    redirect("/login");
  }

  return (
    <>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-950">
        Welcome, {org.name}
      </h1>
      <p className="mt-2 text-sm text-zinc-600">You&apos;re signed in.</p>
      <div className="mt-8">
        <LogoutButton />
      </div>
    </>
  );
}
