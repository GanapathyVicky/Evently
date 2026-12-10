/**
 * Cross-organization access check.
 *
 * Usage:
 *   1. Start the app (npm run dev) and point it at a test database.
 *   2. Run: npx tsx scripts/check-access.ts
 *
 * Optional env:
 *   BASE_URL=http://localhost:3000
 *
 * The script signs up two organizations, creates an event as org A, then
 * verifies org B receives 404 (not data / not 403) for org A's resources.
 */

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

type Session = { cookie: string; orgId: string };

function cookieFrom(res: Response) {
  const raw = res.headers.get("set-cookie") || "";
  const m = raw.match(/session=[^;]+/);
  if (!m) throw new Error("No session cookie in response");
  return m[0];
}

async function json(res: Response) {
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { _raw: text }; }
}

async function signup(label: string): Promise<Session> {
  const email = `sec-${label}-${Date.now()}@example.com`;
  const fd = new FormData();
  fd.set("name", `Sec ${label}`);
  fd.set("email", email);
  fd.set("phone", "+15550000000");
  fd.set("password", "Password123");
  const res = await fetch(`${BASE}/api/auth/signup`, { method: "POST", body: fd });
  const body = await json(res);
  if (!res.ok) throw new Error(`signup ${label} failed: ${res.status} ${JSON.stringify(body)}`);
  return { cookie: cookieFrom(res), orgId: body.data.organization.id };
}

async function req(session: Session, path: string, init?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { ...(init?.headers || {}), cookie: session.cookie },
  });
  const body = await json(res);
  return { status: res.status, body };
}

async function main() {
  console.log(`Base URL: ${BASE}`);
  const a = await signup("a");
  const b = await signup("b");
  console.log(`Org A: ${a.orgId}`);
  console.log(`Org B: ${b.orgId}`);

  const now = new Date();
  const startAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
  const endAt = new Date(now.getTime() + 26 * 60 * 60 * 1000).toISOString();
  const create = await req(a, "/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Org A Private Event",
      category: "Technology",
      description: "Private event used for access-control test.",
      startAt,
      endAt,
      mode: "ONLINE",
      onlineLink: "https://example.com/meet",
      organizerName: "Org A",
      contactEmail: "a@example.com",
      contactPhone: "+15550000001",
      bannerUrl: "",
      logoUrl: "",
    }),
  });
  if (create.status !== 201) throw new Error(`create event failed: ${create.status} ${JSON.stringify(create.body)}`);
  const eventId = create.body.data.event.id as string;
  console.log(`Org A event: ${eventId}`);

  // Get a real ticket category id as org A for ticket update/delete checks.
  const ticketsA = await req(a, `/api/events/${eventId}/tickets`);
  if (ticketsA.status !== 200) throw new Error(`org A tickets failed: ${ticketsA.status}`);
  const ticketId = ticketsA.body.data.categories[0].id as string;

  // Get a participant id by registering (public) so participant detail/export checks are meaningful.
  const pub = await req(a, `/api/events/${eventId}/page`); // ensure event exists/readable by owner
  if (pub.status !== 200) throw new Error(`org A page failed: ${pub.status}`);
  // register via public endpoint (no auth)
  const eventSlug = create.body.data.event.slug as string;
  const regRes = await fetch(`${BASE}/api/public/events/${eventSlug}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ticketCategoryId: ticketId,
      values: { full_name: "Test Person", email: `attendee-${Date.now()}@example.com`, phone: "" },
    }),
  });
  // registration may fail if event not published; that's ok for access checks below (404 still required).
  const regBody = await json(regRes);
  void regBody;

  // Find participant id as org A (may be empty if event not published).
  const listA = await req(a, `/api/events/${eventId}/participants`);
  const participantId = listA.body?.data?.items?.[0]?.id as string | undefined;

  const checks: Array<{ name: string; path: string; init?: RequestInit }> = [
    { name: "GET event", path: `/api/events/${eventId}` },
    { name: "GET tickets", path: `/api/events/${eventId}/tickets` },
    { name: "POST ticket", path: `/api/events/${eventId}/tickets`, init: { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "X", quantity: 1, description: "" }) } },
    { name: "PATCH ticket", path: `/api/events/${eventId}/tickets/${ticketId}`, init: { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "X", quantity: 1, description: "" }) } },
    { name: "DELETE ticket", path: `/api/events/${eventId}/tickets/${ticketId}`, init: { method: "DELETE" } },
    { name: "GET form fields", path: `/api/events/${eventId}/form-fields` },
    { name: "PUT form fields", path: `/api/events/${eventId}/form-fields`, init: { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: [] }) } },
    { name: "GET page", path: `/api/events/${eventId}/page` },
    { name: "PUT page", path: `/api/events/${eventId}/page`, init: { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ theme: { template: "modern", primaryColor: "#0f766e", fontFamily: "Inter", heroHeadline: "", heroSubtitle: "" }, sections: [], bannerUrl: "" }) } },
    { name: "GET participants", path: `/api/events/${eventId}/participants` },
    { name: "GET stats", path: `/api/events/${eventId}/stats` },
    { name: "GET CSV export", path: `/api/events/${eventId}/participants/export` },
    { name: "GET registration settings (PATCH)", path: `/api/events/${eventId}/registration-settings`, init: { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ registrationOpensAt: null, registrationClosesAt: null, maxRegistrations: null }) } },
  ];
  if (participantId) {
    checks.push({ name: "GET participant detail", path: `/api/events/${eventId}/participants/${participantId}` });
  } else {
    console.log("Note: no participant row existed (event likely not published); participant-detail check skipped.");
  }

  let failures = 0;
  for (const c of checks) {
    const r = await req(b, c.path, c.init);
    const ok = r.status === 404;
    console.log(`${ok ? "PASS" : "FAIL"} [${r.status}] ${c.name}`);
    if (!ok) {
      failures++;
      console.log(`  body: ${JSON.stringify(r.body)}`);
    }
  }

  if (failures > 0) {
    console.error(`\n${failures} check(s) failed.`);
    process.exit(1);
  }
  console.log("\nAll cross-org access checks returned 404.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
