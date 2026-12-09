import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function EventDetailPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-primary">Event</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Event details</h1>
        <p className="mt-2 text-sm text-muted-foreground">This page will be expanded in a later task.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Coming next</CardTitle>
          <CardDescription>Event management details are not part of this step.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" disabled>Manage event</Button>
        </CardContent>
      </Card>
    </div>
  );
}