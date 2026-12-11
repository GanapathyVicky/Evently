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
  const imageErrors = new Set([
    "Image must be a JPG, PNG, or WebP file",
    "Image must be 2 MB or smaller",
  ]);
  if (error instanceof Error && imageErrors.has(error.message)) {
    return fail(error.message, 400, { file: [error.message], logo: [error.message] });
  }
  console.error("API error", error);
  return fail("Internal server error", 500);
}


const DEFAULT_MAX_BODY_BYTES = 256 * 1024;

export async function readJsonBody(request: Request, maxBytes = DEFAULT_MAX_BODY_BYTES) {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    return { error: fail("Request body is too large", 413) } as const;
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) {
    return { error: fail("Request body is too large", 413) } as const;
  }
  try {
    return { data: JSON.parse(text) as unknown } as const;
  } catch {
    return { error: fail("Invalid JSON body", 400) } as const;
  }
}
