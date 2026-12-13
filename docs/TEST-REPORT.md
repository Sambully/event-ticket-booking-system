# Test Report

Generated from the backend suite: `cd backend && npm run test:coverage`.

**Result: 65 tests across 3 files, all passing.**
Statement coverage **94.64%**, branch coverage **84.13%**, function coverage **98.03%**.

The suite drives the real Express application through `supertest` against a
real SQLite database, so these are integration tests over the whole stack —
routing, middleware, validation, services and persistence — not mocked units.
Every test truncates the tables first, so cases cannot leak into one another.

Uncovered lines are deliberate: unreachable defensive guards, the production
branches of the environment loader, and the generic 500 handler that exists
for bugs rather than for expected failures.

---

## Test cases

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
All files          |   94.64 |    84.13 |   98.03 |   94.64 |                   
 src               |   83.33 |      100 |     100 |   83.33 |                   
  app.ts           |   83.33 |      100 |     100 |   83.33 | 21-22             
 src/config        |      85 |     12.5 |     100 |      85 |                   
  env.ts           |      85 |     12.5 |     100 |      85 | 13-14,28          
 src/lib           |   97.75 |    88.23 |     100 |   97.75 |                   
  constants.ts     |     100 |      100 |     100 |     100 |                   
  errors.ts        |     100 |      100 |     100 |     100 |                   
  jwt.ts           |   90.47 |    85.71 |     100 |   90.47 | 33-34             
  money.ts         |     100 |      100 |     100 |     100 |                   
  prisma.ts        |     100 |        0 |     100 |     100 | 18                
 src/middleware    |   78.72 |       85 |   85.71 |   78.72 |                   
  async-handler.ts |     100 |      100 |     100 |     100 |                   
  auth.ts          |    90.9 |       90 |     100 |    90.9 | 49-51             
  error-handler.ts |   64.58 |    66.66 |      50 |   64.58 | 17-23,61-71       
  validate.ts      |     100 |      100 |     100 |     100 |                   
 src/modules/auth  |     100 |      100 |     100 |     100 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  auth.routes.ts   |     100 |      100 |     100 |     100 |                   
  auth.schema.ts   |     100 |      100 |     100 |     100 |                   
  auth.service.ts  |     100 |      100 |     100 |     100 |                   
 ...dules/bookings |   95.85 |     90.9 |     100 |   95.85 |                   
  ...controller.ts |   93.75 |    88.88 |     100 |   93.75 | 10-11             
  ...ngs.routes.ts |     100 |      100 |     100 |     100 |                   
  ...ngs.schema.ts |     100 |      100 |     100 |     100 |                   
  ...gs.service.ts |   95.79 |    91.66 |     100 |   95.79 | 170-174           
 ...modules/events |   98.63 |    85.18 |     100 |   98.63 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  events.routes.ts |     100 |      100 |     100 |     100 |                   
  events.schema.ts |     100 |      100 |     100 |     100 |                   
  ...ts.service.ts |   97.56 |    81.81 |     100 |   97.56 | 126,129,173       
-------------------|---------|----------|---------|---------|-------------------
```

## Summary output

```
 Test Files  3 passed (3)
      Tests  65 passed (65)
   Duration  22.28s (transform 322ms, setup 205ms, collect 7.19s, tests 2.10s, environment 1ms, prepare 913ms)
```
