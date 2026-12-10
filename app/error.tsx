"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background px-4 py-16">
      <Card className="mx-auto max-w-xl text-center">
        <CardHeader>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-destructive">Something went wrong</p>
          <CardTitle className="text-2xl">We couldn&apos;t load this page</CardTitle>
          <CardDescription>An unexpected error happened. You can try again.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={reset}>Try again</Button>
        </CardContent>
      </Card>
    </div>
  );
}
