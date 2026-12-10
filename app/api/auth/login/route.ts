import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { loginSchema } from "@/src/lib/validators/auth";
import { setSessionCookie, verifyPassword } from "@/src/lib/auth";
import { fail, handleApiError, ok, readJsonBody } from "@/src/lib/api";

const INVALID_CREDENTIALS = "Invalid email or password";

export async function POST(request: NextRequest) {
  try {
    const parsedBody = await readJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;
    const body = parsedBody.data;
    const data = loginSchema.parse(body);

    const org = await prisma.organization.findUnique({
      where: { email: data.email },
    });

    if (!org) {
      return fail(INVALID_CREDENTIALS, 401);
    }

    const valid = await verifyPassword(data.password, org.passwordHash);
    if (!valid) {
      return fail(INVALID_CREDENTIALS, 401);
    }

    if (!org.isActive) {
      return fail("This account has been deactivated", 403);
    }

    await setSessionCookie({ orgId: org.id, role: org.role });

    const { passwordHash: _passwordHash, ...safeOrg } = org;
    void _passwordHash;

    return ok({ organization: safeOrg });
  } catch (error) {
    return handleApiError(error);
  }
}
