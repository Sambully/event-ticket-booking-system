# Test Report

Generated from the backend suite: `cd backend && npm run test:coverage`.

**Result: 87 tests across 4 files, all passing.**
Statement coverage **94.93%**, branch coverage **82.16%**, function coverage **98.48%**.

The suite drives the real Express application through `supertest` against a
real SQLite database, so these are integration tests over the whole stack —
routing, middleware, validation, services and persistence — not mocked units.

The database is rebuilt from the committed migrations on every run
(`prisma migrate deploy` against a freshly deleted file), so a broken
migration fails here rather than on a deployment. Each test truncates the
tables first, so cases cannot leak into one another.

Uncovered lines are deliberate: unreachable defensive guards, the production
branches of the environment loader and rate limiters, and the generic 500
handler that exists for bugs rather than for expected failures.

## Suites

| File | Covers |
| --- | --- |
| `auth.test.ts` | registration, login, token rejection |
| `events.test.ts` | event CRUD, search, admin-only access |
| `bookings.test.ts` | capacity, concurrency, cancellation |
| `hardening.test.ts` | rules added after a review: past-dating, delete guards, seat invariant, ticket cap, range validation, pagination, transport hardening |

---

## Test cases

- ✓ tests/bookings.test.ts > POST /api/events/:id/book > books tickets and decreases the seats available
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > stores the full booking record
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > charges the price at the time of booking, not the later price
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > requires authentication
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > 404s for an unknown event
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects zero tickets and leaves seats untouched
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects a negative number of tickets and leaves seats untouched
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects a fractional number of tickets and leaves seats untouched
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects booking more tickets than remain, leaving seats untouched
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > allows booking exactly the remaining seats
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > refuses to book an event that has already started
- ✓ tests/bookings.test.ts > POST /api/events/:id/book > never oversells when bookings arrive at the same time
- ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > lets an admin add seats
- ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > forbids a non-admin from adding seats
- ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > rejects zero seats
- ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > rejects a negative count seats
- ✓ tests/bookings.test.ts > POST /api/events/:id/add-seats > rejects a fractional count seats
- ✓ tests/bookings.test.ts > GET /api/bookings/me > returns only the calling user's bookings, newest first
- ✓ tests/bookings.test.ts > GET /api/bookings/me > includes the event details and total price with each booking
- ✓ tests/bookings.test.ts > GET /api/bookings/me > requires authentication
- ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > cancels the booking and returns the seats
- ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > records when the cancellation happened
- ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > refuses a second cancellation and does not return seats twice
- ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > forbids a different user from cancelling
- ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > refuses to cancel once the event has started
- ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > 404s for an unknown booking
- ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > requires authentication
- ✓ tests/hardening.test.ts > events cannot be scheduled in the past > rejects creating an event whose date has already passed
- ✓ tests/hardening.test.ts > events cannot be scheduled in the past > rejects moving an existing event into the past
- ✓ tests/hardening.test.ts > events cannot be scheduled in the past > still allows an event later today
- ✓ tests/hardening.test.ts > deleting an event with bookings > refuses to delete an event that has confirmed bookings
- ✓ tests/hardening.test.ts > deleting an event with bookings > allows deleting an event whose only bookings are cancelled
- ✓ tests/hardening.test.ts > deleting an event with bookings > allows deleting an event with no bookings at all
- ✓ tests/hardening.test.ts > seat count is not directly editable > ignores or rejects seatsAvailable sent to the update endpoint
- ✓ tests/hardening.test.ts > seat count is not directly editable > still allows updating the other fields
- ✓ tests/hardening.test.ts > tickets per booking are capped > rejects a booking above the per-booking limit
- ✓ tests/hardening.test.ts > tickets per booking are capped > allows exactly the limit
- ✓ tests/hardening.test.ts > search range validation > rejects a date range that ends before it starts
- ✓ tests/hardening.test.ts > search range validation > rejects a price range whose maximum is below its minimum
- ✓ tests/hardening.test.ts > listing endpoints are paginated > caps the page size and reports pagination metadata
- ✓ tests/hardening.test.ts > listing endpoints are paginated > honours an offset
- ✓ tests/hardening.test.ts > listing endpoints are paginated > rejects a nonsensical page size
- ✓ tests/hardening.test.ts > listing endpoints are paginated > paginates the caller's bookings too
- ✓ tests/hardening.test.ts > GET /api/events/:id > returns a single event
- ✓ tests/hardening.test.ts > GET /api/events/:id > 404s for an unknown id
- ✓ tests/hardening.test.ts > GET /api/events/:id > returns a past event by id even though listings hide it
- ✓ tests/hardening.test.ts > transport hardening > sets security headers
- ✓ tests/hardening.test.ts > transport hardening > does not advertise the server framework
- ✓ tests/hardening.test.ts > transport hardening > rejects an oversized JSON body
- ✓ tests/events.test.ts > POST /api/events > lets an admin create an event
- ✓ tests/events.test.ts > POST /api/events > forbids a non-admin from creating an event
- ✓ tests/events.test.ts > POST /api/events > requires authentication
- ✓ tests/events.test.ts > POST /api/events > rejects a duplicate event code
- ✓ tests/events.test.ts > POST /api/events > rejects an unknown category with 400
- ✓ tests/events.test.ts > POST /api/events > rejects a negative price with 400
- ✓ tests/events.test.ts > POST /api/events > rejects negative seats with 400
- ✓ tests/events.test.ts > POST /api/events > rejects fractional seats with 400
- ✓ tests/events.test.ts > POST /api/events > rejects a blank name with 400
- ✓ tests/events.test.ts > POST /api/events > rejects an invalid date with 400
- ✓ tests/events.test.ts > GET /api/events > lists only upcoming events, soonest first
- ✓ tests/events.test.ts > GET /api/events > exposes price in major units, not stored minor units
- ✓ tests/events.test.ts > GET /api/events/search > matches on a partial, case-insensitive name
- ✓ tests/events.test.ts > GET /api/events/search > filters by venue, category and price range together
- ✓ tests/events.test.ts > GET /api/events/search > filters by date range inclusively
- ✓ tests/events.test.ts > GET /api/events/search > returns an empty list rather than an error when nothing matches
- ✓ tests/events.test.ts > PUT /api/events/:id > lets an admin update an event
- ✓ tests/events.test.ts > PUT /api/events/:id > rejects an update that would duplicate another event code
- ✓ tests/events.test.ts > PUT /api/events/:id > allows an event to keep its own code on update
- ✓ tests/events.test.ts > PUT /api/events/:id > forbids a non-admin from updating
- ✓ tests/events.test.ts > PUT /api/events/:id > 404s for an unknown event
- ✓ tests/events.test.ts > DELETE /api/events/:id > lets an admin delete an event
- ✓ tests/events.test.ts > DELETE /api/events/:id > forbids a non-admin from deleting
- ✓ tests/events.test.ts > DELETE /api/events/:id > 404s for an unknown event
- ✓ tests/auth.test.ts > POST /api/auth/register > creates a user and returns a token
- ✓ tests/auth.test.ts > POST /api/auth/register > never returns the password or its hash
- ✓ tests/auth.test.ts > POST /api/auth/register > rejects a duplicate email
- ✓ tests/auth.test.ts > POST /api/auth/register > treats email as case-insensitive when detecting duplicates
- ✓ tests/auth.test.ts > POST /api/auth/register > rejects a missing email with 400
- ✓ tests/auth.test.ts > POST /api/auth/register > rejects a malformed email with 400
- ✓ tests/auth.test.ts > POST /api/auth/register > rejects a password under 8 characters with 400
- ✓ tests/auth.test.ts > POST /api/auth/register > rejects a missing name with 400
- ✓ tests/auth.test.ts > POST /api/auth/login > returns a token for correct credentials
- ✓ tests/auth.test.ts > POST /api/auth/login > rejects a wrong password with 401
- ✓ tests/auth.test.ts > POST /api/auth/login > rejects an unknown email with 401
- ✓ tests/auth.test.ts > POST /api/auth/login > gives the same message for unknown email and wrong password
- ✓ tests/auth.test.ts > authentication middleware > rejects a protected route with no token
- ✓ tests/auth.test.ts > authentication middleware > rejects a protected route with a malformed token

---

## Coverage by module

```
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   94.93 |    82.16 |   98.48 |   94.93 |                   
 src               |     100 |      100 |     100 |     100 |                   
  app.ts           |     100 |      100 |     100 |     100 |                   
 src/config        |      88 |    22.22 |     100 |      88 |                   
  env.ts           |      88 |    22.22 |     100 |      88 | 13-14,28          
 src/lib           |   98.18 |    88.88 |     100 |   98.18 |                   
  constants.ts     |     100 |      100 |     100 |     100 |                   
  errors.ts        |     100 |      100 |     100 |     100 |                   
  jwt.ts           |   90.47 |    85.71 |     100 |   90.47 | 33-34             
  money.ts         |     100 |      100 |     100 |     100 |                   
  pagination.ts    |     100 |      100 |     100 |     100 |                   
  prisma.ts        |     100 |        0 |     100 |     100 | 18                
 src/middleware    |   83.14 |    69.04 |   93.33 |   83.14 |                   
  async-handler.ts |     100 |      100 |     100 |     100 |                   
  auth.ts          |    90.9 |       90 |     100 |    90.9 | 49-51             
  error-handler.ts |    67.9 |    47.36 |   66.66 |    67.9 | ...,94,98,105-122 
  security.ts      |   97.77 |    77.77 |     100 |   97.77 | 39                
  validate.ts      |     100 |      100 |     100 |     100 |                   
 src/modules/auth  |     100 |      100 |     100 |     100 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  auth.routes.ts   |     100 |      100 |     100 |     100 |                   
  auth.schema.ts   |     100 |      100 |     100 |     100 |                   
  auth.service.ts  |     100 |      100 |     100 |     100 |                   
 ...dules/bookings |   96.25 |     90.9 |     100 |   96.25 |                   
  ...controller.ts |   94.44 |    88.88 |     100 |   94.44 | 14-15             
  ...ngs.routes.ts |     100 |      100 |     100 |     100 |                   
  ...ngs.schema.ts |     100 |      100 |     100 |     100 |                   
  ...gs.service.ts |   96.09 |    91.66 |     100 |   96.09 | 194-198           
 ...modules/events |   99.25 |     88.4 |     100 |   99.25 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  events.routes.ts |     100 |      100 |     100 |     100 |                   
  events.schema.ts |     100 |      100 |     100 |     100 |                   
  ...ts.service.ts |   98.56 |    83.33 |     100 |   98.56 | 148,151           
-------------------|---------|----------|---------|---------|-------------------
```

## Summary output

```
 Test Files  4 passed (4)
      Tests  87 passed (87)
   Duration  12.13s (transform 288ms, setup 253ms, collect 3.16s, tests 3.39s, environment 1ms, prepare 578ms)
```
