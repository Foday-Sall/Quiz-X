# QuizX — project notes for Claude Code

QuizX (quiz.gm) is a learning app for students: sign in, topic paths, quizzes,
past-paper practice, progress and XP. It is one repository with two apps:

```
Quiz-X/
├── frontend/   React 19 + TypeScript + Vite single-page app (served by nginx)
├── backend/    Laravel 12 API (PHP 8.4, Sanctum tokens, MariaDB)
├── deploy.sh        builds frontend/ and starts the nginx container
├── deploy-ci.sh     run on the VPS by CI: pull main, deploy backend, deploy frontend
└── .github/workflows/deploy.yml   pushes to main → SSH → deploy-ci.sh
```

The old PocketBase backend has been removed. Do not reintroduce it.

## Live system (VPS)

| Piece            | Where it runs                                  | Address                       |
| ---------------- | ---------------------------------------------- | ----------------------------- |
| Frontend (nginx) | container `quizx-frontend`, ports 80/443       | https://quizx.quiz.gm         |
| Laravel API      | container `quizx-backend` on `quizx-net`       | 172.18.0.1:8097 (nginx `/api/`) |
| MariaDB 11.4     | container `quizx-mariadb`                      | 172.18.0.1:3307 (not public)  |
| Past-paper images| files on disk, not in the database             | `backend/storage/app/private/papers/` |
| WordPress (blog) | container `quizx-wordpress` on `quizx-net`     | 172.18.0.1:8098 (nginx `wp.quiz.gm`) |

Docker bridge `quizx-net` is 172.18.0.0/16; 172.18.0.1 is the host. Only the
frontend nginx talks to the API; the API port is bound to that gateway address.

## WordPress (`wp.quiz.gm`)

A separate WordPress site for the blog and marketing pages. It is not part of the quiz app.

- Run with `wordpress/deploy.sh`. Settings (database, password) are in `/home/ubuntu/quizx-wordpress/.env`, mode 600, not in git.
- WordPress files live in the Docker volume `quizx-wordpress-html`. Back the volume up before big changes.
- Database: `wp_quizgm` on the MariaDB server, user `wp_quizgm`.
- TLS: Let's Encrypt certificate for `wp.quiz.gm`, issued with the Cloudflare DNS method, copied to `/home/ubuntu/certs/wp/` and mounted into the frontend nginx container. Renew with certbot in `/home/ubuntu/certs/le`.
- Cloudflare: `wp.quiz.gm` has an A record to the VPS (not proxied) and a CAA record for `letsencrypt.org`. The zone-level CAA only allows `pki.goog`, so the CAA record is required.

## Frontend (`frontend/`)

Commands (run in `frontend/`):

| Command              | Purpose                                   |
| -------------------- | ----------------------------------------- |
| `npm ci`             | Install exact dependencies                |
| `npm run dev`        | Dev server on http://localhost:5173       |
| `npm run type-check` | `tsc --noEmit`                            |
| `npm run lint`       | ESLint (flat config in `eslint.config.js`) |
| `npm run format`     | Prettier on `src/`                        |
| `npm run build`      | Type-check, then `vite build` to `dist/`  |

Stack: React 19, React Router 7, Vite 6, Tailwind CSS 4, shadcn/ui on Radix,
lucide-react, lottie-web.

Structure (`frontend/src/`):

```
main.tsx, router.tsx     entry and routes (pages lazy-loaded)
pages/                   auth/, learn/ (dashboard, subject, quiz, papers)
pages/learn/quiz/        quiz screen parts; use-quiz-game.ts is the game state hook
components/              shared UI; ui/ holds shadcn primitives
data/                    static content (subjects, topics, questions)
lib/api.ts               API client: token storage, api() and submitForm()
lib/auth.ts              sign in / sign up / sign out / password reset
lib/network.ts           requestWithRetry (timeouts, retries), userMessage()
lib/progress/            local progress store, pull.ts, sync.ts, attempts.ts
lib/papers/              past-paper client (api.ts) and cache
lib/quiz/                scoring, start, display (question/answer size tiers), badges
```

Routes: `/`, `/about`, `/privacy`, `/login`, `/signup`, `/forgot-password`,
`/learn` (`?tab=quiz|league|profile`), `/learn/:subject`,
`/learn/:subject/quiz` (`?topic=` or `?mode=past-paper`), `*` → 404.
`components/require-auth.tsx` sends signed-out users to `/login?next=…`.

Conventions: kebab-case file names; PascalCase component exports; `@/` alias for
`src/`; Tailwind for layout, `*.module.css` next to larger components (imported as
`styles`); `styles/app.css` is the only global stylesheet; use `use-page-meta` for titles.

## Backend (`backend/`)

Laravel 12 API. Only `routes/api.php` and `routes/console.php` exist; there are
no web pages. Health check: `GET /up`.

Authentication: Laravel Sanctum personal access tokens. Sign-in returns a token
that the frontend keeps in localStorage and sends as `Authorization: Bearer …`.

Endpoints (all under `/api`):

| Method | Path                       | Auth | Notes                                          |
| ------ | -------------------------- | ---- | ---------------------------------------------- |
| POST   | `/auth/register`           | no   | `{name, email, password}` → `{user, token}`    |
| POST   | `/auth/login`              | no   | 422 with "These credentials do not match our records." |
| POST   | `/auth/logout`             | yes  | revokes the current token                      |
| GET    | `/auth/me`                 | yes  |                                                |
| POST   | `/auth/forgot-password`    | no   | always the same answer (no account leak)       |
| POST   | `/auth/reset-password`     | no   | token from the reset email                     |
| GET/PUT| `/progress`                | yes  | hearts, xp, streak, examSystem, completed      |
| GET    | `/attempts`                | yes  | newest 30                                      |
| POST   | `/attempts`                | yes  | optional client UUID `id` prevents duplicates  |
| GET    | `/papers/subjects`         | yes  | subjects with question and paper counts        |
| GET    | `/papers/years?subject=`   | yes  |                                                |
| GET    | `/papers/questions`        | yes  | random sample, no answers (`subject`, `count`, `year`) |
| GET    | `/papers/paper-list`       | yes  |                                                |
| GET    | `/papers/paper-questions`  | yes  | one paper with answers (`subject`, `paper`)    |
| POST   | `/papers/grade`            | yes  | `{subject, id, choice}` → correct letter, explanation |
| GET    | `/papers/image/{subject}/{file}` | yes | serves a stored image                  |

Data:

- Tables: `users`, `personal_access_tokens`, `learn_states` (one row per user),
  `attempts` (UUID primary key), `papers`, `paper_passages`, `paper_questions`.
- Past papers are imported from the old per-subject SQLite files with
  `php artisan papers:import <folder>` (the folder holds `questions/`, `files/`,
  `diagrams/`). The import replaces each subject's rows and copies the images to
  `storage/app/private/papers/`. Base64 images inside question text are moved to
  disk and the text is cleaned, so the database holds no image data.
- Images are never stored in the database and are excluded from git.

Layout: `app/Http/Controllers/Api/` (AuthController, ProgressController,
AttemptController, PapersController), `app/Models/`, `app/Console/Commands/ImportPapers.php`,
`database/migrations/`, `tests/Feature/Api/` (AuthTest, ProgressAndAttemptsTest, PapersTest).

Config: `.env` (not in git) sets `DB_HOST=172.18.0.1`, `DB_PORT=3307`, `DB_DATABASE=quizx`,
`FRONTEND_URL=https://quizx.quiz.gm`, `APP_ENV=production`, `APP_DEBUG=false`.
Password reset emails link to `FRONTEND_URL/reset-password?token=…&email=…`.

### Backend commands

Run PHP through Docker (PHP is not installed on the host). The image is
`serversideup/php:8.4-fpm-nginx`, and the project is mounted at `/var/www/html` to
match production. `~/bin/quizx-php` wraps this:

```bash
~/bin/quizx-php artisan test          # needs dev packages (see below)
~/bin/quizx-php artisan migrate
~/bin/quizx-php artisan route:list --path=api
```

Tests use the database `quizx_test` on the same MariaDB. They need dev packages,
so install them first: `composer install` (dev included). Production uses `--no-dev`.

### Deploy

`backend/deploy.sh` does, in order: `composer install --no-dev`, `config:clear`,
`migrate --force`, `config:cache`, `route:cache`, `event:cache`, grants the
`www-data` group write access to `storage` and `bootstrap/cache`, then replaces the
`quizx-backend` container and waits for `/up`.

`deploy-ci.sh` runs `backend/deploy.sh` and then `deploy.sh` (frontend). CI runs it on every push to `main`.

### Gotchas (learned the hard way)

- The PHP workers run as `www-data` (uid 33). Do not run the container as a
  non-root user: the image's nginx setup needs root at startup. Keep the default
  and use the group permission step in `deploy.sh`.
- Do not run Artisan at a different path than the container. Cached config stores
  absolute paths, so `/app` vs `/var/www/html` breaks the app.
- `sudo` is not available to Claude on this VPS. Permission fixes go through a
  root Docker container (`--user 0:0`).
- Before `config:cache`, always `config:clear`. A stale cache can point at the wrong path.
- MariaDB must stay bound to `172.18.0.1`, not `0.0.0.0` or `127.0.0.1`. Containers
  reach it through the gateway address.

## Working rules for Claude

- Commit and push only when the user asks. Pushing to `main` triggers the live deploy.
- Never commit `.env` files, database files, `vendor/`, `node_modules/`, or
  `storage/app/private/papers/`. Secrets live in `backend/.env` and
  `/home/ubuntu/quizx-mariadb/.env` (mode 600).
- Keep changes scoped to the request. Do not rename or move files without asking.
- Run the checks before committing: frontend `type-check`, `lint`, `build`; backend `artisan test`.
- Do not change or remove the `quizx-api` container; it belongs to a different project.
- Backups of the PocketBase data are in `/home/ubuntu/backups/`. Keep them.
