# Event Registration Platform

Full-stack app: organizations sign up, create events, build a public landing page and a custom registration form, set free ticket categories with seat limits, and manage participants. This is a hiring assignment; the author must be able to explain every line.

## Stack
Next.js App Router + TypeScript, Tailwind CSS, PostgreSQL (Neon) via Prisma 6, Zod, React Hook Form, JWT (jose) in an httpOnly cookie, bcryptjs, Cloudinary (images), Nodemailer (email). Follow the conventions of the installed Next.js version (for example params and cookies() are async in 15+, and middleware is named proxy in 16+).

## Structure
- src/app/api/** : route handlers. Keep them thin: parse, validate, call a service, return JSON.
- src/services/** : business logic and Prisma queries.
- src/lib/** : prisma client, auth/session, env, cloudinary, email, Zod validators.
- src/components/page-renderer : draws the landing page from sections + theme. Used for BOTH the preview and the public page.
- src/components/form-renderer : draws the registration form from FormField rows.

## Rules
1. Security: every dashboard API takes the organization id from the session, never from the body or URL. Queries for events and registrations MUST filter by that organizationId. Return 404 (not 403) when a resource belongs to another org.
2. Validate all input with Zod on the server, and reuse the same schemas on the client.
3. Never return passwordHash or secrets. Never commit .env.
4. Registration must check event status, registration window and seat availability inside a database transaction with a row lock on the event.
5. API responses: { data } on success and { error: { message, fields? } } on failure, with correct HTTP status codes.
6. Keep code simple and readable: small functions, clear names, comments only where the why is not obvious. No unused code, no over-engineering.
7. UI is mobile-first and responsive, with loading, empty and error states on every screen.
8. Dates are stored in UTC and displayed in Asia/Kolkata.
9. After finishing a task: run `npx tsc --noEmit` and `npm run lint`, fix all errors, then list the changed files and summarize the key logic in plain language.
10. Do not run git commit. The author commits manually after reviewing.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
