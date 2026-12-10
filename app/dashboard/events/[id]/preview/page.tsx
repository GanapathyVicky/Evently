import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireOrg } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { PageRenderer, RegistrationAvailability } from "@/src/components/page-renderer";
import { eventFontVariables } from "@/src/components/page-renderer/fonts";
import { getAvailability } from "@/src/services/availability";
import type { PageSectionRecord } from "@/src/lib/validators/sections";
import { PreviewFrame } from "@/components/preview-frame";

type PageProps = { params: Promise<{ id: string }> };

export default function EventPreviewPage({ params }: PageProps) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading preview...</div>}>
      <PreviewContent params={params} />
    </Suspense>
  );
}

async function PreviewContent({ params }: PageProps) {
  let org;
  try {
    org = await requireOrg();
  } catch {
    redirect("/login");
  }

  const { id } = await params;
  const event = await prisma.event.findFirst({
    where: { id, organizationId: org.id },
    include: {
      organization: { select: { name: true, logoUrl: true } },
      pageSections: { orderBy: { position: "asc" } },
    },
  });

  if (!event) notFound();

  const availability = await getAvailability(event.id);
  const sections = event.pageSections as unknown as PageSectionRecord[];

  return (
    <div className={eventFontVariables}>
      <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-900">
        Preview ? not published. Only you can see this page.
      </div>
      <PreviewFrame>
        <PageRenderer
          event={event}
          sections={sections}
          theme={event.theme}
          registrationSlot={
            availability ? (
              <RegistrationAvailability availability={availability} />
            ) : (
              <div className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground">Registration information is unavailable.</div>
            )
          }
        />
      </PreviewFrame>
    </div>
  );
}
