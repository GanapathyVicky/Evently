import { clearSessionCookie } from "@/src/lib/auth";
import { ok } from "@/src/lib/api";

export async function POST() {
  await clearSessionCookie();
  return ok({ success: true });
}
