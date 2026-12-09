import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/src/lib/auth";

type FieldErrors = Record<string, string[]>;

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function fail(message: string, status = 400, fields?: FieldErrors) {
  return NextResponse.json(
    { error: { message, ...(fields ? { fields } : {}) } },
    { status },
  );
}

export function zodFieldErrors(error: ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    fields[key] = fields[key] ?? [];
    fields[key].push(issue.message);
  }
  return fields;
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return fail("Validation failed", 400, zodFieldErrors(error));
  }
  if (error instanceof AuthError) {
    return fail(error.message, error.status);
  }
  if (error instanceof Error && error.message === "Logo must be a JPG, PNG, or WebP image") {
    return fail(error.message, 400, { logo: [error.message] });
  }
  if (error instanceof Error && error.message === "Logo must be 2 MB or smaller") {
    return fail(error.message, 400, { logo: [error.message] });
  }
  return fail("Internal server error", 500);
}
