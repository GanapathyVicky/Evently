import { z } from "zod";

export const ticketCategorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80, "Name is too long"),
  description: z.string().trim().max(200).optional().or(z.literal("")),
  quantity: z.coerce.number().int("Quantity must be a whole number").min(0, "Quantity cannot be negative"),
});

export const registrationSettingsSchema = z.object({
  registrationOpensAt: z.string().datetime().nullable().optional(),
  registrationClosesAt: z.string().datetime().nullable().optional(),
  maxRegistrations: z.coerce.number().int().min(1, "Must be at least 1").nullable().optional(),
});
