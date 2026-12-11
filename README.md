# Evently

## Overview
Evently is a full-stack event registration platform. An organization signs up, creates events, builds a public event page and a custom registration form, defines free ticket categories with seat limits, and manages participants.

- **Organizers (authenticated):** use the dashboard to create/edit events, configure tickets/form/page, publish/close/cancel/delete events, and view/export registrations.
- **Attendees (public, no login):** view a published event page at `/event/<slug>` and submit a registration when registration is open.

Live URL: https://evently-web-green.vercel.app/

## Tech stack
- **Next.js 16 (App Router) + React 19 + TypeScript** ? single codebase for UI and API route handlers (no separate backend service).
- **PostgreSQL (Neon)** ? relational data (organizations, events, tickets, registrations) with constraints and transactions.
- **Prisma 6** ? typed schema/migrations and database access.
- **Zod 4** ? request/input validation shared by server and client forms.
- **React Hook Form** ? form state/validation wiring on the client.
- **JWT (`jose`) in an httpOnly cookie** ? stateless org session; verified in server routes and in `proxy.ts`.
- **bcryptjs** ? password hashing.
- **Cloudinary** ? image uploads (banner/logo/speaker/sponsor); serverless runtime has no persistent local disk.
- **Nodemailer (Mailtrap sandbox SMTP)** ? sends registration confirmation email after a successful registration (sandbox for safe testing).
- **Tailwind CSS 4 + shadcn/ui (base-nova)** ? UI components/styling.

## Features

### Completed
- [x] Organization signup/login/logout/me (`/signup`, `/login`, httpOnly JWT session).
- [x] Route protection via `proxy.ts` (dashboard requires valid session; logged-in users redirected away from login/signup).
- [x] Dashboard: event list with status/search filters, event creation wizard.
- [x] Event workspace: Overview, Participants, Details, Registration Form, Page Builder, Tickets tabs.
- [x] Event details edit (PATCH, same Zod schema as creation) with field errors and success toast.
- [x] Ticket categories CRUD (quantity/registered/remaining), seat counts based on confirmed registrations.
- [x] Dynamic registration form builder + public form renderer (reserved/core fields + custom fields).
- [x] Public landing page builder/renderer with sections (About/Schedule/Speakers/Sponsors/Venue/FAQ/Contact) and theme.
- [x] Event actions: Publish (with checklist/validation), Unpublish, Close/Reopen registrations, Cancel, Delete (in-app confirm dialog).
- [x] Publish rules enforced in both UI and API: >=1 ticket category with quantity > 0, end date in future, registration form contains an email field.
- [x] Public registration: validates event status/window/capacity, saves registration in a DB transaction with row lock, enforces unique email per event, sends confirmation email.
- [x] Participants list with search/filter/pagination, participant detail, CSV export (UTF-8 BOM, IST timestamps, formula-neutralized).
- [x] Registration settings (opens/closes/max registrations) API + service.
- [x] Image upload endpoint (Cloudinary) with type/size checks.
- [x] Health endpoint (`GET /api/health`) checking DB connectivity.
- [x] Idempotent Prisma seed (demo org + sample event + 25 registrations).
- [x] Zod validation on server (and reused on client where applicable), body size limits, basic per-IP registration rate limit.

### Skipped
- [ ] Admin role/panel (schema has `Role`, but no admin flows).
- [ ] Payments/paid tickets.
- [ ] Public event discovery/listing page (events are accessed by slug).
- [ ] Password reset / email verification / org profile editing.
- [ ] Attendee self-service cancel/edit.
- [ ] Automated tests.

### Known issues
- [ ] In-memory registration rate limit resets on restart and is not shared across instances.
- [ ] Email delivery depends on SMTP config; with Mailtrap sandbox messages are captured, not delivered to real inboxes.
- [ ] No background job/retry queue for confirmation email (sent after commit, failure is logged/ignored).
- [ ] Public registration capacity is enforced per ticket category and optional event max; there is no waitlist.
- [ ] `takenDown` flag exists in schema but no admin UI/flow manages it.
- [ ] Some image elements use `<img>` (lint warnings) instead of `next/image`.

## Local setup

### Prerequisites
- Node.js 20+
- npm
- A PostgreSQL database (Neon recommended; project uses `DATABASE_URL` + `DIRECT_URL`)

### Steps
```bash
git clone <your-repo-url>
cd Evently
npm install
```

Copy env file and fill values:
```bash
# PowerShell
Copy-Item .env.example .env
```

Create a Neon Postgres database, then set `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) in `.env`.

Run migrations and seed:
```bash
npx prisma migrate dev
npm run db:seed
```

Start dev server:
```bash
npm run dev
```
Open http://localhost:3000.

### Environment variables
Defined/validated in `src/lib/env.ts` (all required):

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (Neon pooled URL recommended). Used by Prisma at runtime. |
| `DIRECT_URL` | PostgreSQL direct connection string. Used by Prisma migrations (`migrate deploy/dev`). |
| `JWT_SECRET` | Secret for signing/verifying session JWTs (min 32 chars). |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for image uploads. |
| `CLOUDINARY_API_KEY` | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret. |
| `SMTP_HOST` | SMTP host (Mailtrap sandbox for local testing). |
| `SMTP_PORT` | SMTP port (number, e.g. `587`). |
| `SMTP_USER` | SMTP username. |
| `SMTP_PASS` | SMTP password. |
| `EMAIL_FROM` | From address for outgoing emails (e.g. `Evently <noreply@example.com>`). |
| `NEXT_PUBLIC_APP_URL` | Public app base URL (e.g. `http://localhost:3000`, production `https://evently-web-green.vercel.app`). Used for absolute links (e.g. publish dialog). |

## Database schema

ER diagram: [docs/er-diagram.md](docs/er-diagram.md)

```mermaid
erDiagram
    Organization ||--o{ Event : "has many"
    Event ||--o{ PageSection : "has many"
    Event ||--o{ FormField : "has many"
    Event ||--o{ TicketCategory : "has many"
    Event ||--o{ Registration : "has many"
    TicketCategory ||--o{ Registration : "has many"

    Organization {
        String id PK
        String name
        String email UK
        String phone
        String passwordHash
        String logoUrl "nullable"
        String description "nullable"
        Role role "default ORG"
        Boolean isActive "default true"
        DateTime createdAt
        DateTime updatedAt
    }

    Event {
        String id PK
        String organizationId FK
        String name
        String slug UK
        String description
        String category
        DateTime startAt
        DateTime endAt
        EventMode mode
        String venue "nullable"
        String onlineLink "nullable"
        String organizerName
        String contactEmail
        String contactPhone "nullable"
        String bannerUrl "nullable"
        String logoUrl "nullable"
        EventStatus status "default DRAFT"
        DateTime registrationOpensAt "nullable"
        DateTime registrationClosesAt "nullable"
        Int maxRegistrations "nullable"
        Boolean registrationsClosed "default false"
        Boolean takenDown "default false"
        Json theme
        DateTime createdAt
        DateTime updatedAt
    }

    PageSection {
        String id PK
        String eventId FK
        SectionType type
        String title
        Json content
        Int position
        Boolean enabled "default true"
        DateTime createdAt
        DateTime updatedAt
    }

    FormField {
        String id PK
        String eventId FK
        String key "unique per event"
        String label
        FieldType type
        Boolean required
        String placeholder "nullable"
        Json options "nullable"
        Json validation "nullable"
        Int position
        DateTime createdAt
        DateTime updatedAt
    }

    TicketCategory {
        String id PK
        String eventId FK
        String name
        String description "nullable"
        Int quantity
        Int position
        DateTime createdAt
        DateTime updatedAt
    }

    Registration {
        String id PK
        String eventId FK
        String ticketCategoryId FK
        String registrationCode UK
        String fullName
        String email
        String phone "nullable"
        Json answers
        RegistrationStatus status "default CONFIRMED"
        DateTime createdAt
        DateTime updatedAt
    }
```

Key design choices:
- **JSON for flexible content:** `PageSection.content`, `FormField.options/validation`, `Registration.answers`, and `Event.theme` store shape-varying data without schema churn.
- **Separate registration columns:** `Registration.fullName/email/phone` are stored as columns (also mirrored into `answers`) so listing/search/export/filtering is simple and indexable.
- **Uniqueness constraints:** `Organization.email`, `Event.slug`, `Registration.registrationCode`, unique `(eventId, email)` per registration, unique `(eventId, key)` per form field.
- **Seat safety:** public registration runs in a transaction (`$transaction` + row lock `SELECT ... FOR UPDATE` on the event) and rechecks window/capacity before creating a confirmed registration.
- **Delete behavior:** ticket categories restrict delete when registrations exist; other child records cascade from event/org.

## Test credentials
Seeded by `npm run db:seed` (`prisma/seed.ts`, idempotent):

- Organization: **CodeCraft Club**
- Email: `demo@codecraft.dev`
- Password: `Demo@12345`
- Sample event (PUBLISHED): **Build Your First Full-Stack App: A Hands-On Workshop**
- Sample event URL: https://evently-web-green.vercel.app/event/fullstack-workshop-2027

## Assumptions
- One organization account owns its events; no team members/roles beyond the `ORG` session.
- Public registration requires no attendee account.
- Free tickets only (quantity/seat limits, no payment).
- A registrant is unique per event by email (`@@unique([eventId, email])`).
- ?Email field present? publish rule is satisfied by a form field with type `EMAIL` or key `email`.
- Dates/times are stored as timestamps (UTC in DB) and displayed in Asia/Kolkata.
- Confirmation emails are sent via SMTP (Mailtrap sandbox in development/testing).
- Image uploads go to Cloudinary; URLs may also be stored directly for seeded/demo content.
- `NEXT_PUBLIC_APP_URL` is the canonical public base URL.
- No git commits are made by the agent; changes are reviewed/committed manually.

## Project structure
```text
app/                     # Next.js App Router pages + API route handlers
  api/                   # JSON endpoints (auth, events, public registration, upload, health)
  dashboard/             # Authenticated organizer UI
  event/[slug]/          # Public event page
  login/, signup/        # Auth pages
components/              # UI components (dashboard, builders, shadcn/ui)
src/
  components/            # Public page/form renderers
  lib/                   # prisma, env, auth, api helpers, validators, email, cloudinary
  services/              # Business logic / Prisma queries
prisma/
  schema.prisma          # Data model
  migrations/            # SQL migrations
  seed.ts                # Idempotent seed
docs/                    # ER diagram
proxy.ts                 # Route protection (Next.js proxy/middleware file)
```

## API overview

All mutating/reading dashboard APIs require an authenticated org session (`requireOrg()`). Responses use `{ data }` on success and `{ error: { message, fields? } }` on failure.

| Module | Method | Route | Purpose |
|---|---|---|---|
| Health | GET | `/api/health` | DB connectivity check |
| Auth | POST | `/api/auth/signup` | Register organization |
| Auth | POST | `/api/auth/login` | Login, set session cookie |
| Auth | POST | `/api/auth/logout` | Clear session cookie |
| Auth | GET | `/api/auth/me` | Current org session/profile |
| Events | GET/POST | `/api/events` | List/create events for current org |
| Events | GET/PATCH/DELETE | `/api/events/:id` | Get/update/delete owned event |
| Events | POST | `/api/events/:id/publish` | Publish (validates publish rules) |
| Events | POST | `/api/events/:id/unpublish` | Move back to draft |
| Events | POST | `/api/events/:id/close-registrations` | Close registrations |
| Events | POST | `/api/events/:id/reopen-registrations` | Reopen registrations |
| Events | POST | `/api/events/:id/cancel` | Cancel event |
| Tickets | GET/POST | `/api/events/:id/tickets` | List/create ticket categories |
| Tickets | PATCH/DELETE | `/api/events/:id/tickets/:ticketId` | Update/delete ticket category |
| Form | GET/PUT | `/api/events/:id/form-fields` | Read/replace registration form fields |
| Page | GET/PUT | `/api/events/:id/page` | Read/update landing page config/sections |
| Registration settings | GET/PUT | `/api/events/:id/registration-settings` | Read/update registration window/max/capacity settings |
| Participants | GET | `/api/events/:id/participants` | List/search/filter participants |
| Participants | GET | `/api/events/:id/participants/:registrationId` | Participant detail |
| Participants | GET | `/api/events/:id/participants/export` | CSV export |
| Stats | GET | `/api/events/:id/stats` | Event stats/counts for dashboard |
| Upload | POST | `/api/upload` | Authenticated image upload (Cloudinary) |
| Public | POST | `/api/public/events/:slug/register` | Public event registration (no auth) |

## Security notes
- **Access control:** org identity comes from the signed httpOnly session cookie (not request body). Dashboard APIs/services scope queries by `organizationId`; cross-org/missing resources return 404.
- **Auth/session:** passwords are hashed with bcryptjs; JWT is signed with `jose` (HS256, exp). `proxy.ts` performs edge-safe JWT presence/validity checks for route redirects; APIs verify session and active org.
- **Validation:** Zod validates inputs on the server; JSON body size limits are enforced for JSON/upload routes. Public registration includes basic per-IP rate limiting.
- **Data safety:** parameterized Prisma queries; registration capacity enforced in a DB transaction with row lock; confirmation email is sent after commit.
- **Public rendering:** stored URLs are constrained to http/https where validated; public page rendering uses safe URL checks for links/images. No secrets returned in API responses.
