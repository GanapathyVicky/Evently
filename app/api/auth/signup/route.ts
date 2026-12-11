import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { signupSchema } from "@/src/lib/validators/auth";
import { hashPassword, setSessionCookie } from "@/src/lib/auth";
import { uploadImage } from "@/src/lib/cloudinary";
import { fail, handleApiError, ok } from "@/src/lib/api";

const MAX_SIGNUP_BODY_BYTES = 3 * 1024 * 1024;
const MAX_OTP_ATTEMPTS = 5;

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
      otp: String(formData.get("otp") ?? ""),
    };

    const data = signupSchema.parse(raw);

    const otpRecord = await prisma.signupOtp.findUnique({ where: { email: data.email } });
    if (!otpRecord) {
      return fail("Verification code is invalid or expired. Please request a new code.", 400, { otp: ["Invalid or expired code"] });
    }
    if (otpRecord.expiresAt.getTime() < Date.now()) {
      await prisma.signupOtp.delete({ where: { email: data.email } }).catch(() => null);
      return fail("Verification code has expired. Please request a new code.", 400, { otp: ["Code expired"] });
    }
    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await prisma.signupOtp.delete({ where: { email: data.email } }).catch(() => null);
      return fail("Too many incorrect attempts. Please request a new code.", 400, { otp: ["Too many attempts"] });
    }

    const otpOk = await bcrypt.compare(data.otp, otpRecord.codeHash);
    if (!otpOk) {
      await prisma.signupOtp.update({ where: { email: data.email }, data: { attempts: { increment: 1 } } }).catch(() => null);
      return fail("Incorrect verification code.", 400, { otp: ["Incorrect code"] });
    }

    const existingOrg = await prisma.organization.findUnique({ where: { email: data.email }, select: { id: true } });
    if (existingOrg) {
      await prisma.signupOtp.delete({ where: { email: data.email } }).catch(() => null);
      return fail("Email is already in use", 409, { email: ["Email is already in use"] });
    }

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

    await prisma.signupOtp.delete({ where: { email: data.email } }).catch(() => null);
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
