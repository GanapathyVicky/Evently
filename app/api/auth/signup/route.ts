import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { signupSchema } from "@/src/lib/validators/auth";
import { hashPassword, setSessionCookie } from "@/src/lib/auth";
import { uploadImage } from "@/src/lib/cloudinary";
import { fail, handleApiError, ok } from "@/src/lib/api";

const MAX_SIGNUP_BODY_BYTES = 3 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const contentLength = request.headers.get("content-length");
    if (contentLength && Number(contentLength) > MAX_SIGNUP_BODY_BYTES) {
      return fail("Request body is too large", 413);
    }
    const formData = await request.formData();

    const raw = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      password: String(formData.get("password") ?? ""),
      description: String(formData.get("description") ?? ""),
    };

    const data = signupSchema.parse(raw);

    const logoValue = formData.get("logo");
    let logoUrl: string | null = null;
    if (logoValue instanceof File && logoValue.size > 0) {
      logoUrl = await uploadImage(logoValue, "evently/organizations");
    }

    const passwordHash = await hashPassword(data.password);

    const org = await prisma.organization.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash,
        description: data.description || null,
        logoUrl,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        logoUrl: true,
        description: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await setSessionCookie({ orgId: org.id, role: org.role });

    return ok({ organization: org }, 201);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return fail("Email is already in use", 409, {
        email: ["Email is already in use"],
      });
    }
    return handleApiError(error);
  }
}
