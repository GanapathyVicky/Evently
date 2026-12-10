import { prisma } from "@/src/lib/prisma";
import { parseEventTheme, parseSectionContent, type PageSectionRecord } from "@/src/lib/validators/sections";
import type { PageBuilderPutInput } from "@/src/lib/validators/page-builder";

const eventSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  category: true,
  startAt: true,
  endAt: true,
  mode: true,
  venue: true,
  onlineLink: true,
  organizerName: true,
  contactEmail: true,
  contactPhone: true,
  bannerUrl: true,
  logoUrl: true,
  status: true,
  theme: true,
  organization: { select: { name: true, logoUrl: true } },
  pageSections: { orderBy: { position: "asc" as const } },
} as const;

export async function getEventPageForOrg(orgId: string, eventId: string) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: eventSelect,
  });
  if (!event) return null;

  const theme = parseEventTheme(event.theme);
  const sections: PageSectionRecord[] = event.pageSections.map((s) => ({
    id: s.id,
    type: s.type,
    title: s.title,
    content: s.content,
    position: s.position,
    enabled: s.enabled,
  }));

  return { event, theme, sections };
}

export async function saveEventPageForOrg(orgId: string, eventId: string, input: PageBuilderPutInput & { bannerUrl?: string | null }) {
  const existing = await prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: { id: true },
  });
  if (!existing) return null;

  const theme = parseEventTheme(input.theme);
  const sections = input.sections
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((s, index) => ({
      type: s.type,
      title: s.title.trim(),
      enabled: s.enabled,
      position: index,
      content: parseSectionContent(s.type, s.content),
    }));

  await prisma.$transaction(async (tx) => {
    await tx.event.update({
      where: { id: eventId },
      data: {
        theme,
        ...(input.bannerUrl !== undefined ? { bannerUrl: input.bannerUrl || null } : {}),
      },
    });

    await tx.pageSection.deleteMany({ where: { eventId } });
    if (sections.length > 0) {
      await tx.pageSection.createMany({
        data: sections.map((s) => ({
          eventId,
          type: s.type,
          title: s.title,
          content: s.content,
          position: s.position,
          enabled: s.enabled,
        })),
      });
    }
  });

  return getEventPageForOrg(orgId, eventId);
}

export type EventPageData = NonNullable<Awaited<ReturnType<typeof getEventPageForOrg>>>;