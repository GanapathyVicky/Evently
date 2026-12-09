import { z } from "zod";

export const EVENT_CATEGORIES = [
  "Technology",
  "Business",
  "Workshop",
  "Cultural",
  "Sports",
  "Other",
] as const;

const phonePattern = /^\+?[0-9\s\-()]{7,20}$/;

export const createEventSchema = z
  .object({
    name: z.string().trim().min(3, "Name must be at least 3 characters").max(100, "Name must be 100 characters or less"),
    category: z.enum(EVENT_CATEGORIES, { message: "Select a category" }),
    description: z.string().trim().min(10, "Description must be at least 10 characters").max(5000, "Description is too long"),
    startAt: z.string().datetime({ message: "Start date and time is required" }),
    endAt: z.string().datetime({ message: "End date and time is required" }),
    mode: z.enum(["ONLINE", "OFFLINE"], { message: "Select a mode" }),
    venue: z.string().trim().max(200).optional().or(z.literal("")),
    onlineLink: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
    organizerName: z.string().trim().min(2, "Organizer name is required").max(100),
    contactEmail: z.string().trim().toLowerCase().email("Enter a valid contact email"),
    contactPhone: z.string().trim().regex(phonePattern, "Enter a valid contact phone"),
    bannerUrl: z.string().trim().url().optional().or(z.literal("")),
    logoUrl: z.string().trim().url().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    const start = new Date(data.startAt);
    const end = new Date(data.endAt);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start >= end) {
      ctx.addIssue({ code: "custom", path: ["endAt"], message: "End time must be after start time" });
    }
    if (data.mode === "ONLINE") {
      if (!data.onlineLink) {
        ctx.addIssue({ code: "custom", path: ["onlineLink"], message: "Online link is required for online events" });
      }
    }
    if (data.mode === "OFFLINE") {
      if (!data.venue) {
        ctx.addIssue({ code: "custom", path: ["venue"], message: "Venue is required for offline events" });
      }
    }
  });

export const updateEventSchema = createEventSchema;

export type CreateEventInput = z.infer<typeof createEventSchema>;
