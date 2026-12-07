# QuizX backend

Laravel 12 API for QuizX: accounts (Sanctum tokens), learning progress, quiz attempts
and past-paper questions. Stored in MariaDB; past-paper images are files on the server.

## Setup (development)

```bash
cp .env.example .env          # then set DB_* to the MariaDB instance
~/bin/quizx-php artisan key:generate
~/bin/quizx-php artisan migrate
composer install              # dev packages included, for tests
~/bin/quizx-php artisan test
```

`~/bin/quizx-php` runs PHP 8.4 in Docker at `/var/www/html`, the same path as production.

## Deploy

`deploy.sh` installs production packages, runs migrations, caches config and restarts
the `quizx-backend` container. CI runs it on every push to `main`.

## Past papers

```bash
~/bin/quizx-php artisan papers:import /path/to/quiz-papers
```

The folder must contain `questions/*.db`, `files/` and `diagrams/`. The import replaces
each subject's rows and copies the images to `storage/app/private/papers/`.

See `../CLAUDE.md` for the endpoint list and project notes.
