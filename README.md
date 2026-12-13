# 🎟 Showpass — Event Ticket Booking System

A full-stack event ticket booking application, built as a TDD kata.

Browse upcoming concerts, conferences, sports fixtures and theatre; search and
filter them; book tickets; and cancel bookings. Administrators manage the
catalogue and top up seats.

![Events listing](docs/screenshots/01-events-signed-out.jpg)

---

## Contents

- [What it does](#what-it-does)
- [Tech stack](#tech-stack)
- [Running it locally](#running-it-locally)
- [API reference](#api-reference)
- [Business rules](#business-rules)
- [Design decisions](#design-decisions)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## What it does

**For visitors**
- Browse upcoming events, soonest first (past events never appear)
- Search by name, and filter by venue, category, date range and price range
- Register and sign in

**For signed-in users**
- Book tickets, with a quantity picker and a live running total
- View their own bookings, newest first
- Cancel a booking before the event starts, releasing the seats

**For administrators**
- Create, update and delete events
- Add seats to an existing event

---

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Backend | Node.js + TypeScript + Express | Strict typing end to end |
| Database | SQLite via Prisma | Runs with no DB server; schema ports to PostgreSQL unchanged |
| Auth | JWT + bcrypt | Stateless tokens, hashed passwords |
| Validation | Zod | One schema defines both runtime checks and the TypeScript type |
| Tests | Vitest + Supertest | Fast, and drives the real app over HTTP |
| Frontend | React 18 + Vite + TypeScript | Standard modern SPA toolchain |
| Styling | Tailwind CSS v4 | Design tokens declared in CSS, no JS config |
| CI | GitHub Actions | Typecheck, test and build both halves on every push |

---

## Running it locally

**Prerequisites:** Node.js 20 or newer, and npm.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env          # defaults work as-is for local development
npx prisma generate           # generate the Prisma client
npx prisma migrate deploy     # create the database from the committed migrations
npm run db:seed               # optional: load demo events and accounts
npm run dev                   # http://localhost:4000
```

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

Vite proxies `/api` to `http://localhost:4000`, so there is no CORS setup and
no environment variable to configure for local development.

### Demo accounts

Available after running `npm run db:seed`:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@example.com` | `Password123!` |
| User | `user@example.com` | `Password123!` |

The seed also creates a sold-out event and one already in the past, so the
disabled booking states are visible without building data by hand.

### Running the tests

```bash
cd backend
npm test                      # run once
npm run test:watch            # watch mode
npm run test:coverage         # with a coverage report
```

---

## API reference

All request and response bodies are JSON. Protected routes expect
`Authorization: Bearer <token>`.

### Auth

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create an account, returns a token |
| `POST` | `/api/auth/login` | Public | Sign in, returns a token |

### Events

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Public | Upcoming events, soonest first |
| `GET` | `/api/events/search` | Public | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Public | A single event, including past ones |
| `POST` | `/api/events` | Admin | Create an event |
| `PUT` | `/api/events/:id` | Admin | Update an event |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats, body `{ "seats": 50 }` |

### Bookings

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | User | Book tickets, body `{ "tickets": 2 }` |
| `GET` | `/api/bookings/me` | User | The caller's bookings, newest first |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel a booking |

### Pagination

`GET /api/events`, `/api/events/search` and `/api/bookings/me` accept `limit`
(1–100, default 20) and `offset`, and return the rows alongside a `meta`
block:

```json
{
  "events": [],
  "meta": { "total": 42, "limit": 20, "offset": 0 }
}
```

The rows and the count are read in one transaction, so the total cannot drift
from the page beside it.

### Error format

Every failure uses one envelope, so clients branch on `code` rather than
parsing messages:

```json
{
  "error": {
    "code": "EVENT_CODE_TAKEN",
    "message": "Event code \"CONCERT-001\" is already in use by another event"
  }
}
```

---

## Business rules

| Rule | Behaviour |
| --- | --- |
| Unique event code | No two events share a code. Create or update with a taken code → `409`. An event may keep its own code when updated. |
| Ticket count | A whole number, at least 1, never more than the seats left. Invalid → `400`, and **seats do not change**. |
| No past events | An event whose date and time have passed cannot be booked → `400`. |
| Booking record | Stores user, event, ticket count, unit price at booking time, total price, timestamp and status. |
| Price at booking time | Repricing an event later does not change what an existing booking cost. |
| Cancellation | Owner only, before the event starts. Releases the seats, stamps `cancelledAt`, and cannot happen twice (`409`). |
| No overselling | Concurrent bookings for the last seats cannot both succeed. |
| Future events only | An event cannot be created in, or moved into, the past. |
| Delete is guarded | An event with confirmed bookings cannot be deleted; cascading would destroy paid records. Cancelled bookings do not block it. |
| Seats are not directly editable | `PUT /events/:id` refuses `seatsAvailable`. Seats move only through booking, cancellation and add-seats, so the live counter cannot drift from the bookings taken. |
| Ticket cap | At most 10 tickets per booking, enforced by the API rather than trusted from the client. |
| Sane ranges | Search rejects `startDate > endDate` and `minPrice > maxPrice` instead of returning a misleading empty list. |

---

## Design decisions

**Money is stored as integer minor units.** Prices live in the database as
paise (`ticketPriceMinor`), never as floats, so totals are exact. Conversion
to rupees happens only at the API boundary.

**Seat capacity is enforced by a conditional UPDATE, not a read-then-write.**
Booking issues `UPDATE events SET seats = seats - n WHERE id = ? AND seats >= n`
inside a transaction. A check-then-act implementation passes every
single-request test but oversells under concurrency; the guarded decrement
makes the race impossible. A test fires two simultaneous bookings at the last
seats and asserts only one succeeds.

**The unit price is copied onto the booking.** Without it, an admin changing a
price would silently rewrite the cost of bookings already made.

**Domain errors do not know about HTTP.** Services throw typed errors
(`NotFoundError`, `ConflictError`, …) and one middleware maps them to status
codes, so the rules stay testable without an HTTP layer.

**Login failures are indistinguishable.** Unknown email and wrong password
return the same message, and a bcrypt comparison runs even when no user
matches, so the endpoint cannot be used to discover which emails have accounts.

**The interface is built around the object it sells.** A warm paper ground,
one deep green, and near-black ink - and every event drawn as a ticket, with
a date stub and a torn edge punched through at both ends. The shape does the
work a label otherwise would: in a grid of twenty, you know what you are
looking at before you read any of it. The restraint elsewhere is what lets
that read - colour is reserved for meaning (green confirmed, claret
cancelled, amber running low) and is used nowhere as decoration.

Type carries the hierarchy rather than weight and colour: a high-contrast
serif for display, Inter for anything read at speed, and tabular figures
wherever a price or a seat count sits in a column. Motion is short and
explanatory - things rise as they arrive, the dialog grows from slightly
under full size, a press gives - and the whole system is switched off under
`prefers-reduced-motion`.

**Seats have exactly three movers.** Booking, cancellation and add-seats.
Allowing `PUT /events/:id` to set `seatsAvailable` meant an admin saving an
unrelated field from a stale form could hand out seats that did not exist.
The field is now rejected outright rather than silently dropped, so a client
is told its write did not happen.

**The API is hardened at the transport layer too.** `helmet` for baseline
headers, CORS restricted to configured origins rather than wide open, a 100kb
JSON body cap, and rate limits that are tighter on the credential endpoints
than elsewhere. None of it changes behaviour; it narrows what a hostile or
broken client can do.

**Migrations are committed, and the tests run them.** The suite rebuilds its
database with `prisma migrate deploy` rather than `db push`, so a migration
that is wrong fails in CI instead of on a deployment.

**SQLite over an in-memory store.** The kata requires a real database. SQLite
gives a reviewer a zero-setup clone-and-run, and the Prisma schema moves to
PostgreSQL by changing one line.

---

## Testing

**106 tests, all passing: 87 on the backend, 19 on the frontend.** Full
backend output in [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md). GitHub
Actions runs the typechecks, both suites and both builds on every push.

The backend's 87 are integration tests at 94.93% statement coverage:
`supertest` drives the real Express app against a real SQLite database,
exercising routing, middleware, validation, services and persistence
together. The database is rebuilt from the committed migrations on every
run, and tables are truncated before each test, so cases cannot leak into
one another.

The frontend's 19 use Vitest and Testing Library against jsdom, with the API
client stubbed at the module boundary. They are aimed rather than spread:
the booking dialog's arithmetic and refusal path, and the cancellation rules
- the two flows that move money and seats. Statement coverage there is
46.41%, and that number is honest about what is not covered: the auth pages,
the admin table and most of the API client have no tests. Interaction is
driven through `user-event` rather than synthetic DOM events, so the tests
go through the same code path a real click does.

```bash
cd frontend && npm test        # 19 tests
cd backend  && npm test        # 87 tests
```

### How TDD shows up in the history

The commit log alternates deliberately — each `test:` commit is red when
written, and the `feat:` commit that follows makes it green:

```
chore: scaffold backend with TypeScript, Prisma and Vitest
test: specify registration, login and token rejection (red)
feat: implement registration, login and JWT auth (green)
test: specify event CRUD, search and admin-only access (red)
feat: implement event CRUD and multi-filter search (green)
test: specify booking, seat capacity and cancellation rules (red)
feat: implement booking, seat capacity and cancellation (green)
...
test(api): specify the rules a backend review found missing (red)
feat(api): close the gaps the backend review found (green)
test(web): specify that the listing reports the true event count (red)
feat(web): report the true event count when the list is cut short (green)
refactor(web): name the values that more than one module relies on
```

Each red commit message records how many tests fail at that point, and each
green commit records the passing count. In two cases a test drove a change to
the implementation rather than the reverse: the duplicate-code error was
reworded to name "event code" because the test asked for it, and a validation
failure that reported only "Request validation failed" now leads with the
actual problem, because a test asserted on the message a user would see.

The refactor step is a commit of its own rather than something folded into
a green one. With the suite passing, three bare numbers that had been
repeated across modules - the per-booking cap, the list entrance stagger and
the ticket padding the perforation is positioned against - were given names
in one place. No behaviour changed, and the same 19 tests passed before and
after, which is the only reason the change was safe to make at all.

Not every repeat was worth removing. The button variants already shared a
base, and two service lookups that merely resembled each other were left
alone rather than forced behind a shared helper.

The last backend cycle came from reviewing the finished backend rather than
from the original brief. It found eight gaps — past-dated events, a delete that
cascaded away paid bookings, a directly-editable seat counter, an
unenforced ticket cap, unvalidated ranges, no pagination, no single-event
route and no transport hardening — and closed them the same way.

---

## Screenshots

| | |
| --- | --- |
| **Events listing** — search, filters, sold-out and started states | ![Events](docs/screenshots/02-events-signed-in.jpg) |
| **Booking dialog** — quantity picker with a running total | ![Booking dialog](docs/screenshots/03-booking-dialog.jpg) |
| **Booking confirmed** — seat count drops immediately | ![Confirmed](docs/screenshots/04-booking-confirmed.jpg) |
| **My bookings** — per-user list with cancellation | ![My bookings](docs/screenshots/05-my-bookings.jpg) |
| **Cancelled** — seats released, cancel disabled | ![Cancelled](docs/screenshots/06-booking-cancelled.jpg) |
| **Admin** — manage events and top up seats | ![Admin](docs/screenshots/07-admin-manage-events.jpg) |

---

## My AI Usage

> **⚠️ TO BE COMPLETED BY SAMARTH BEFORE SUBMISSION.**
> The factual record below is accurate and can stand as written. The
> *reflection* subsection is yours to write — it asks what you thought of the
> experience, and nobody else can answer that honestly on your behalf.
> Delete this note once you have filled that part in.

**In one line: this project was guided by me and coded by AI.**

### Tool used

**Claude Code (Claude Opus 5)**, run through the Claude desktop app, across
two sessions on this kata — the second continues the first, which ran out of
context. Both transcripts are in [`prompts/`](prompts/).

### How it was used

Claude Code did the bulk of the hands-on work in this repository:

- **Reading the brief.** Extracted and summarised the assessment PDF into a
  checklist of requirements.
- **Scaffolding.** Project structure, TypeScript and Vitest configuration,
  Prisma schema, and the test harness.
- **Test-first cycles.** Wrote each failing test suite, ran it to confirm the
  red state, then wrote the implementation that turned it green. The red state
  was verified by actually running the suite — for the auth cycle, by stashing
  the implementation so the tree matched the test-only commit.
- **Design decisions.** Proposed and implemented integer minor units for
  money, the conditional-UPDATE guard against overselling, capturing the unit
  price on the booking, and the typed error hierarchy.
- **Frontend.** All React components, pages, the API client and the Tailwind
  design tokens — including a full redesign after I rejected the first two
  attempts.
- **The frontend suite.** Nineteen tests, one cycle of which was genuinely
  test-first: the failing tests were written and run red before the
  behaviour existed, and the commits are labelled accordingly. The rest are
  regression cover written after the fact, and are labelled as that rather
  than dressed up as TDD.
- **Verification.** Drove the running application in a browser to confirm the
  booking and cancellation flows end to end, and captured the screenshots above.
- **Documentation.** This README and the generated test report.

### Who did what

To be precise about the split, because "guided by me, coded by AI" is a
headline rather than a full account:

**Mine**
- Setting the goal and the scope, and deciding the project went ahead.
- The repository, and the decision to work test-first with AI assistance.
- Direction and course-correction during the session, and review of the
  output before it was committed.

**Claude Code's**
- Essentially all of the code: backend, test suites, frontend and these docs.
- The technical design decisions documented above — integer minor units for
  money, the conditional-UPDATE guard against overselling, capturing the unit
  price on the booking, the typed error hierarchy. It proposed each one with
  its reasoning; I accepted them rather than originating them.
- Running the suites, verifying the red states, and driving the finished app
  in a browser to confirm the flows.

Every commit it contributed to carries a
`Co-authored-by: Claude Opus 5 <noreply@anthropic.com>` trailer, so this split
is visible per commit in `git log` and not only summarised here.

### My reflection

> _Write 3–5 sentences here in your own words. Prompts worth answering:_
> - _What did using AI this heavily change about how the work felt?_
> - _Where did you have to push back on, correct, or redirect it?_
> - _What would you have done differently without it — and would the result
>   have been better or worse?_
> - _What are you now responsible for understanding that you did not write
>   yourself?_

### Chat transcript

Both sessions are in [`prompts/`](prompts/), as the raw `.jsonl` the app
exports and as a readable Markdown rendering of the same content. A single
email address belonging to the tooling is redacted, which the assessment
permits; nothing else has been changed, removed or reordered.

They are working transcripts. They contain false starts, mistakes and the
time spent finding them, a design rebuilt twice, blunt instructions, and
places where the assistant declined to do what it was asked and said why —
including a disagreement about commit authorship. See
[`prompts/README.md`](prompts/README.md).

---

## Project structure

```
event-ticket-booking-system/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # data model
│   │   └── seed.ts              # demo data
│   ├── src/
│   │   ├── config/              # validated environment
│   │   ├── lib/                 # errors, money, jwt, prisma client
│   │   ├── middleware/          # auth, validation, error translation
│   │   ├── modules/
│   │   │   ├── auth/            # schema → service → controller → routes
│   │   │   ├── events/
│   │   │   └── bookings/
│   │   ├── app.ts               # express app (exported for tests)
│   │   └── server.ts            # process entry point
│   └── tests/                   # integration suites + factories
├── frontend/
│   ├── src/
│   │   ├── components/          # Navbar, EventCard, BookingDialog, …
│   │   ├── context/             # auth state
│   │   ├── lib/                 # api client, types, constants, formatting
│   │   └── pages/               # Events, Login, Register, MyBookings, Admin
│   └── tests/                   # component suites + render helpers
├── docs/
│   ├── TEST-REPORT.md
│   └── screenshots/
└── prompts/                     # raw AI chat history, both sessions
```
