# Quiz X

The quiz.gm landing page as a standalone React + TypeScript + Vite app.

```
frontend/   the landing page (React 19, Vite 6)
deploy.sh   builds frontend/ and serves it with nginx (Docker) on port 80
```

## Run locally

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # outputs frontend/dist
```

The Log In / Get Started buttons link to `VITE_APP_URL` (default `https://quiz.gm`).
Copy `frontend/.env.example` to `frontend/.env` to change it.

## Styles

`frontend/src/css/landing/` is split by concern (tokens, base, layout, navbar, components…). All colour tokens are scoped to
`.qz-landing` (not `:root`) so they can't collide with another theme's `--primary`, `--border`, etc.
