import { z } from "zod";

const phonePattern = /^\+?[0-9\s\-()]{7,20}$/;

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(phonePattern, "Enter a valid phone number"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Password must include at least one letter")
    .regex(/[0-9]/, "Password must include at least one number"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or less")
    .optional()
    .or(z.literal("")),
  otp: z.string().trim().regex(/^[0-9]{6}$/, "Enter the 6-digit code"),
});

export const signupOtpRequestSchema = signupSchema.omit({ otp: true });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type SignupOtpRequestInput = z.infer<typeof signupOtpRequestSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
