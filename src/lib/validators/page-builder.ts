import { z } from "zod";
import { SECTION_TYPES, sectionContentSchemas, eventThemeSchema } from "@/src/lib/validators/sections";

const httpUrl = z.string().trim().url().refine((v) => { try { const p=new URL(v).protocol; return p==="http:"||p==="https:"; } catch { return false; } }, "URL must start with http:// or https://");

const MAX_SECTION_ITEMS = 30;
const MAX_SECTIONS = 40;

const sectionInputSchema = z.object({
  id: z.string().optional(),
  type: z.enum(SECTION_TYPES),
  title: z.string().trim().min(1).max(120),
  enabled: z.boolean(),
  position: z.number().int().min(0),
  content: z.unknown(),
});

export const pageBuilderPutSchema = z.object({
  theme: eventThemeSchema,
  bannerUrl: httpUrl.nullable().optional().or(z.literal("")),
  sections: z.array(sectionInputSchema).max(MAX_SECTIONS),
}).superRefine((data, ctx) => {
  const aboutCount = data.sections.filter((s) => s.type === "ABOUT").length;
  const venueCount = data.sections.filter((s) => s.type === "VENUE").length;
  const contactCount = data.sections.filter((s) => s.type === "CONTACT").length;
  if (aboutCount > 1) ctx.addIssue({ code: "custom", path: ["sections"], message: "Only one ABOUT section is allowed" });
  if (venueCount > 1) ctx.addIssue({ code: "custom", path: ["sections"], message: "Only one VENUE section is allowed" });
  if (contactCount > 1) ctx.addIssue({ code: "custom", path: ["sections"], message: "Only one CONTACT section is allowed" });

  data.sections.forEach((section, index) => {
    const schema = sectionContentSchemas[section.type];
    const parsed = schema.safeParse(section.content ?? {});
    if (!parsed.success) {
      ctx.addIssue({ code: "custom", path: ["sections", index, "content"], message: "Invalid section content" });
      return;
    }

    // list size limits
    const content = parsed.data as Record<string, unknown>;
    for (const [key, value] of Object.entries(content)) {
      if (Array.isArray(value) && value.length > MAX_SECTION_ITEMS) {
        ctx.addIssue({ code: "custom", path: ["sections", index, "content", key], message: `Maximum ${MAX_SECTION_ITEMS} items allowed` });
      }
    }
  });
});

export type PageBuilderPutInput = z.infer<typeof pageBuilderPutSchema>;
export type PageSectionInput = z.infer<typeof sectionInputSchema>;