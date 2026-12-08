# Quiz X API

Express 5 + Better Auth + PostgreSQL (Drizzle). Serves the Quiz X React app at `/api`.

## Setup

```bash
cp .env.example .env        # set BETTER_AUTH_SECRET (32+ chars) and DATABASE_URL
npm install
npm run db:migrate          # creates the app and auth tables
npm run dev                 # http://localhost:8080
```

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | /api/health | no | Health check |
| POST | /api/auth/otp/send | no | Email a 6-digit sign-up code |
| POST | /api/auth/register | no | Create account with the code, returns `{ user, token }` |
| POST | /api/auth/login | no | Sign in, returns `{ user, token }` |
| POST | /api/auth/logout | no | End the session |
| POST | /api/auth/forgot-password | no | Send a reset link (same answer for any email) |
| POST | /api/auth/google/exchange | no | Not set up yet (501) |
| GET | /api/me | yes | Current user |
| GET | /api/progress | yes | Hearts, XP, streak, completed topics |
| PUT | /api/progress | yes | Save progress |
| GET | /api/attempts | yes | Last 30 quiz attempts |
| POST | /api/attempts | yes | Save an attempt (safe to retry) |
| GET | /api/papers/paper-list?subject= | no | Past papers by year |
| GET | /api/papers/paper-questions?subject=&paper= | no | Questions of one paper |
| POST | /api/profile/avatar | yes | Upload a JPG, PNG or WebP photo (max 2 MB) |
| DELETE | /api/profile/avatar | yes | Remove the photo |

Signed-in routes take `Authorization: Bearer <token>`. Errors are `{ "message": "..." }`.

## Not done yet

- Email sending: codes and reset links are logged to the console (`src/lib/mail.ts`).
- Google sign-in for the React app (the endpoint returns 501).
- Past-paper content: the `papers` tables are empty until content is imported.
- League: the app still computes it on the device.
