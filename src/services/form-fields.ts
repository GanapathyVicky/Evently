import { prisma } from "@/src/lib/prisma";
import { slugifyFieldKey, type FormFieldInput } from "@/src/lib/validators/dynamic-form";

export async function getFormFieldsForOrg(orgId: string, eventId: string) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: { id: true },
  });
  if (!event) return null;
  return prisma.formField.findMany({
    where: { eventId: event.id },
    orderBy: { position: "asc" },
  });
}

function normalizeOptions(options: string[] | null | undefined) {
  const clean = (options ?? []).map((o) => o.trim()).filter(Boolean);
  return Array.from(new Set(clean));
}

export function validateFormFieldRules(fields: FormFieldInput[]) {
  const errors: Record<string, string[]> = {};

  if (fields.length < 1 || fields.length > 30) {
    errors.form = ["Form must have between 1 and 30 fields"];
  }

  const keys = new Set<string>();
  fields.forEach((field, index) => {
    const key = field.key.trim();
    if (keys.has(key)) {
      errors[`fields.${index}.key`] = [`Duplicate key "${key}"`];
    }
    keys.add(key);

    const needsOptions = ["DROPDOWN", "RADIO", "CHECKBOX"].includes(field.type);
    const options = normalizeOptions(field.options);
    if (needsOptions && options.length < 2) {
      errors[`fields.${index}.options`] = ["Provide at least 2 unique options"];
    }
    if (!needsOptions && options.length > 0) {
      // ignore extra options
    }

    if (field.validation?.minLength != null && field.validation?.maxLength != null) {
      if (field.validation.minLength > field.validation.maxLength) {
        errors[`fields.${index}.validation.minLength`] = ["Min length cannot be greater than max length"];
      }
    }
    if (field.validation?.min != null && field.validation?.max != null) {
      if (field.validation.min > field.validation.max) {
        errors[`fields.${index}.validation.min`] = ["Min cannot be greater than max"];
      }
    }
  });

  const byKey = new Map(fields.map((f) => [f.key, f]));
  const fullName = byKey.get("full_name");
  const email = byKey.get("email");
  if (!fullName) errors["fields.full_name"] = ["The full_name field is required"];
  if (!email) errors["fields.email"] = ["The email field is required"];

  if (fullName) {
    if (fullName.type !== "SHORT_TEXT") errors["fields.full_name.type"] = ["full_name must be SHORT_TEXT"];
    if (!fullName.required) errors["fields.full_name.required"] = ["full_name must be required"];
  }
  if (email) {
    if (email.type !== "EMAIL") errors["fields.email.type"] = ["email must be EMAIL"];
    if (!email.required) errors["fields.email.required"] = ["email must be required"];
  }

  return { ok: Object.keys(errors).length === 0, errors };
}

export function normalizeFieldInput(field: FormFieldInput, index: number): FormFieldInput {
  const needsOptions = ["DROPDOWN", "RADIO", "CHECKBOX"].includes(field.type);
  const options = needsOptions ? normalizeOptions(field.options) : [];
  return {
    key: field.key.trim() || slugifyFieldKey(field.label) || `field_${index + 1}`,
    label: field.label.trim(),
    type: field.type,
    required: field.required,
    placeholder: field.placeholder?.trim() || null,
    options: needsOptions ? options : null,
    validation: field.validation ?? null,
    position: index,
  };
}

export async function replaceFormFieldsForOrg(orgId: string, eventId: string, fields: FormFieldInput[]) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
    select: { id: true },
  });
  if (!event) return null;

  const normalized = fields.map((f, i) => normalizeFieldInput(f, i));
  const validation = validateFormFieldRules(normalized);
  if (!validation.ok) {
    return { error: validation.errors };
  }

  await prisma.$transaction(async (tx) => {
    await tx.formField.deleteMany({ where: { eventId: event.id } });
    await tx.formField.createMany({
      data: normalized.map((field) => ({
        eventId: event.id,
        key: field.key,
        label: field.label,
        type: field.type,
        required: field.required,
        placeholder: field.placeholder ?? null,
        options: field.options ?? undefined,
        validation: field.validation ?? undefined,
        position: field.position,
      })),
    });
  });

  return prisma.formField.findMany({ where: { eventId: event.id }, orderBy: { position: "asc" } });
}