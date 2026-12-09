import { z } from "zod";

export const FIELD_TYPES = [
  "SHORT_TEXT",
  "LONG_TEXT",
  "EMAIL",
  "PHONE",
  "NUMBER",
  "DROPDOWN",
  "RADIO",
  "CHECKBOX",
  "DATE",
] as const;

export type FieldTypeValue = (typeof FIELD_TYPES)[number];

export type FormFieldDefinition = {
  key: string;
  label: string;
  type: FieldTypeValue;
  required: boolean;
  placeholder?: string | null;
  options?: string[] | null;
  validation?: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
  } | null;
};

export const formFieldInputSchema = z.object({
  key: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1, "Label is required").max(100, "Label is too long"),
  type: z.enum(FIELD_TYPES),
  required: z.boolean(),
  placeholder: z.string().trim().max(200).optional().nullable(),
  options: z.array(z.string().trim().min(1).max(100)).optional().nullable(),
  validation: z
    .object({
      minLength: z.coerce.number().int().min(0).optional(),
      maxLength: z.coerce.number().int().min(0).optional(),
      min: z.coerce.number().optional(),
      max: z.coerce.number().optional(),
    })
    .optional()
    .nullable(),
  position: z.coerce.number().int().min(0),
});

export const formFieldsPutSchema = z.object({
  fields: z.array(formFieldInputSchema).min(1, "At least one field is required").max(30, "Maximum 30 fields allowed"),
});

export type FormFieldInput = z.infer<typeof formFieldInputSchema>;

const phonePattern = /^\+?[0-9]{7,15}$/;

function applyTextRules(schema: z.ZodString, field: FormFieldDefinition) {
  let s = schema;
  const minLength = field.validation?.minLength;
  const maxLength = field.validation?.maxLength;
  if (typeof minLength === "number") s = s.min(minLength, `${field.label} must be at least ${minLength} characters`);
  if (typeof maxLength === "number") s = s.max(maxLength, `${field.label} must be at most ${maxLength} characters`);
  return s;
}

function buildSingleFieldSchema(field: FormFieldDefinition): z.ZodTypeAny {
  const options = (field.options ?? []).map((o) => o.trim()).filter((o) => o.length > 0);

  switch (field.type) {
    case "SHORT_TEXT":
    case "LONG_TEXT": {
      let s = applyTextRules(z.string().trim(), field);
      if (field.required) {
        s = s.min(1, `${field.label} is required`);
        return s;
      }
      return s.optional().or(z.literal(""));
    }
    case "EMAIL": {
      const s = z.string().trim().email("Enter a valid email address");
      if (field.required) return s.min(1, `${field.label} is required`);
      return z.union([z.literal(""), s]).optional();
    }
    case "PHONE": {
      const s = z.string().trim().regex(phonePattern, "Enter a valid phone number");
      if (field.required) return s.min(1, `${field.label} is required`);
      return z.union([z.literal(""), s]).optional();
    }
    case "NUMBER": {
      const min = field.validation?.min;
      const max = field.validation?.max;
      const numberSchema = z.string().trim().superRefine((val, ctx) => {
        if (val === "") {
          if (field.required) ctx.addIssue({ code: "custom", message: `${field.label} is required` });
          return;
        }
        const num = Number(val);
        if (!Number.isFinite(num)) {
          ctx.addIssue({ code: "custom", message: `${field.label} must be a number` });
          return;
        }
        if (typeof min === "number" && num < min) {
          ctx.addIssue({ code: "custom", message: `${field.label} must be at least ${min}` });
        }
        if (typeof max === "number" && num > max) {
          ctx.addIssue({ code: "custom", message: `${field.label} must be at most ${max}` });
        }
      });
      if (field.required) return numberSchema;
      return numberSchema.optional().or(z.literal(""));
    }
    case "DROPDOWN":
    case "RADIO": {
      if (field.required) {
        return z.string().min(1, `${field.label} is required`).refine((val) => options.includes(val), {
          message: `Select a valid option for ${field.label}`,
        });
      }
      return z
        .string()
        .optional()
        .or(z.literal(""))
        .refine((val) => !val || options.includes(val), {
          message: `Select a valid option for ${field.label}`,
        });
    }
    case "CHECKBOX": {
      let arr = z.array(z.string());
      arr = arr.superRefine((vals, ctx) => {
        for (const v of vals) {
          if (!options.includes(v)) {
            ctx.addIssue({ code: "custom", message: `Invalid option selected for ${field.label}` });
            return;
          }
        }
      });
      if (field.required) {
        return arr.min(1, `Select at least one option for ${field.label}`);
      }
      return arr.optional().default([]);
    }
    case "DATE": {
      if (field.required) {
        return z.string().min(1, `${field.label} is required`).refine((val) => !Number.isNaN(Date.parse(val)), {
          message: `Enter a valid date for ${field.label}`,
        });
      }
      return z.union([z.literal(""), z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
        message: `Enter a valid date for ${field.label}`,
      })]).optional();
    }
    default: {
      const s = z.string().trim();
      return field.required ? s.min(1, `${field.label} is required`) : s.optional().or(z.literal(""));
    }
  }
}

export function buildRegistrationSchema(fields: FormFieldDefinition[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const field of fields) {
    shape[field.key] = buildSingleFieldSchema(field);
  }
  return z.object(shape);
}

export function slugifyFieldKey(label: string) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s_]/g, "")
    .replace(/[\s-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50);
}