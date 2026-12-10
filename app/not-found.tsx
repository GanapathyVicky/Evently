import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background px-4 py-16">
      <Card className="mx-auto max-w-xl text-center">
        <CardHeader>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">404</p>
          <CardTitle className="text-3xl">Page not found</CardTitle>
          <CardDescription>The page you asked for doesn&apos;t exist or may have been moved.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-3">
          <Button render={<Link href="/" />} nativeButton={false}>Go home</Button>
          <Button variant="outline" render={<Link href="/dashboard" />} nativeButton={false}>Dashboard</Button>
        </CardContent>
      </Card>
    </div>
  );
}
