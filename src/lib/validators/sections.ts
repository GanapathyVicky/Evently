import { z } from "zod";

export const SECTION_TYPES = ["ABOUT", "SCHEDULE", "SPEAKERS", "SPONSORS", "VENUE", "FAQ", "CONTACT"] as const;
export type SectionTypeValue = (typeof SECTION_TYPES)[number];

const httpUrl = z.string().trim().url().refine((v) => {
  try { const p = new URL(v).protocol; return p === "http:" || p === "https:"; } catch { return false; }
}, "URL must start with http:// or https://");
const optionalHttpUrl = httpUrl.optional().or(z.literal("")).default("");

export const aboutContentSchema = z.object({
  body: z.string().max(10000).default(""),
  highlights: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
});
export type AboutContent = z.infer<typeof aboutContentSchema>;

export const scheduleItemSchema = z.object({
  time: z.string().trim().max(100).default(""),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).optional().default(""),
  speaker: z.string().trim().max(200).optional().default(""),
});
export const scheduleContentSchema = z.object({
  items: z.array(scheduleItemSchema).max(100).default([]),
});
export type ScheduleContent = z.infer<typeof scheduleContentSchema>;

export const speakerItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().max(120).optional().default(""),
  bio: z.string().trim().max(1000).optional().default(""),
  photoUrl: optionalHttpUrl,
});
export const speakersContentSchema = z.object({
  items: z.array(speakerItemSchema).max(100).default([]),
});
export type SpeakersContent = z.infer<typeof speakersContentSchema>;

export const sponsorItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  logoUrl: optionalHttpUrl,
  website: optionalHttpUrl,
  tier: z.string().trim().max(60).optional().default("Sponsor"),
});
export const sponsorsContentSchema = z.object({
  items: z.array(sponsorItemSchema).max(100).default([]),
});
export type SponsorsContent = z.infer<typeof sponsorsContentSchema>;

export const venueContentSchema = z.object({
  address: z.string().trim().max(500).optional().default(""),
  mapLink: optionalHttpUrl,
  note: z.string().trim().max(1000).optional().default(""),
  onlineLink: optionalHttpUrl,
});
export type VenueContent = z.infer<typeof venueContentSchema>;

export const faqItemSchema = z.object({
  question: z.string().trim().min(1).max(300),
  answer: z.string().trim().min(1).max(2000),
});
export const faqContentSchema = z.object({
  items: z.array(faqItemSchema).max(100).default([]),
});
export type FaqContent = z.infer<typeof faqContentSchema>;

export const contactContentSchema = z.object({
  name: z.string().trim().max(120).optional().default(""),
  email: z.string().trim().email().optional().or(z.literal("")).default(""),
  phone: z.string().trim().max(40).optional().default(""),
  website: optionalHttpUrl,
  instagram: optionalHttpUrl,
  x: optionalHttpUrl,
  linkedin: optionalHttpUrl,
});
export type ContactContent = z.infer<typeof contactContentSchema>;

export const sectionContentSchemas = {
  ABOUT: aboutContentSchema,
  SCHEDULE: scheduleContentSchema,
  SPEAKERS: speakersContentSchema,
  SPONSORS: sponsorsContentSchema,
  VENUE: venueContentSchema,
  FAQ: faqContentSchema,
  CONTACT: contactContentSchema,
} as const;

export type SectionContentByType = {
  ABOUT: AboutContent;
  SCHEDULE: ScheduleContent;
  SPEAKERS: SpeakersContent;
  SPONSORS: SponsorsContent;
  VENUE: VenueContent;
  FAQ: FaqContent;
  CONTACT: ContactContent;
};

export const pageSectionSchema = z.object({
  id: z.string(),
  type: z.enum(SECTION_TYPES),
  title: z.string(),
  content: z.unknown(),
  position: z.number().int(),
  enabled: z.boolean(),
});
export type PageSectionRecord = z.infer<typeof pageSectionSchema>;

export function parseSectionContent<T extends SectionTypeValue>(type: T, content: unknown): SectionContentByType[T] {
  const schema = sectionContentSchemas[type];
  const parsed = schema.safeParse(content ?? {});
  if (parsed.success) return parsed.data as SectionContentByType[T];
  return schema.parse({}) as SectionContentByType[T];
}

export const eventThemeSchema = z.object({
  template: z.string().default("modern"),
  primaryColor: z.string().trim().default("#0f766e"),
  fontFamily: z.string().trim().default("Inter"),
  heroHeadline: z.string().trim().max(200).default(""),
  heroSubtitle: z.string().trim().max(400).default(""),
});
export type EventTheme = z.infer<typeof eventThemeSchema>;

export function parseEventTheme(theme: unknown): EventTheme {
  const parsed = eventThemeSchema.safeParse(theme ?? {});
  if (parsed.success) return parsed.data;
  return eventThemeSchema.parse({});
}