"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <Alert variant="destructive" className="max-w-2xl">
      <AlertTitle>Could not load this event</AlertTitle>
      <AlertDescription>
        <p>Something went wrong while loading the event. You can try again.</p>
        <Button className="mt-4" variant="outline" onClick={reset}>Try again</Button>
      </AlertDescription>
    </Alert>
  );
}
