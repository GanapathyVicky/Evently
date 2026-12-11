import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { signupOtpRequestSchema } from "@/src/lib/validators/auth";
import { sendSignupOtpEmail } from "@/src/lib/email";
import { fail, handleApiError, ok, readJsonBody } from "@/src/lib/api";

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

function makeCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function POST(request: NextRequest) {
  try {
    const parsedBody = await readJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;
    const data = signupOtpRequestSchema.parse(parsedBody.data);

    const existingOrg = await prisma.organization.findUnique({ where: { email: data.email }, select: { id: true } });
    if (existingOrg) {
      return fail("Email is already in use", 409, { email: ["Email is already in use"] });
    }

    const now = Date.now();
    const existing = await prisma.signupOtp.findUnique({ where: { email: data.email }, select: { updatedAt: true } });
    if (existing && now - existing.updatedAt.getTime() < RESEND_COOLDOWN_MS) {
      return fail("Please wait before requesting another code.", 429);
    }

    const code = makeCode();
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(now + OTP_TTL_MS);

    await prisma.signupOtp.upsert({
      where: { email: data.email },
      update: { codeHash, expiresAt, attempts: 0 },
      create: { email: data.email, codeHash, expiresAt, attempts: 0 },
    });

    await sendSignupOtpEmail(data.email, code);

    return ok({ sent: true, expiresInSeconds: OTP_TTL_MS / 1000 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fail("Email is already in use", 409, { email: ["Email is already in use"] });
    }
    return handleApiError(error);
  }
}
