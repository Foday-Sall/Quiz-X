# Quiz X

The quiz.gm web app: landing page, sign in / sign up, and the student dashboard (`/learn`),
built with React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui and React Router.

There is no backend yet. Accounts, progress, hearts, XP and quiz history are demo data stored
in the browser's `localStorage`. Demo login: `demo@quiz.gm` / `Demo1234`.

## Getting started

```bash
cd frontend
npm install
npm run dev         # http://localhost:5173
```

| Script               | What it does                          |
| -------------------- | ------------------------------------- |
| `npm run dev`        | Start the dev server                  |
| `npm run build`      | Type-check and build to `dist/`       |
| `npm run preview`    | Serve the production build locally    |
| `npm run lint`       | ESLint                                |
| `npm run format`     | Prettier                              |
| `npm run type-check` | TypeScript only                       |

## Project structure

```
frontend/src/
├── main.tsx              app entry: mounts the router
├── router.tsx            all routes (each page is lazy-loaded)
├── pages/                one file per route
│   ├── auth/             login, signup, forgot password
│   └── learn/            dashboard, subject topic path, quiz game
├── components/
│   ├── ui/               shadcn/ui primitives
│   ├── auth/             auth page layout
│   ├── landing/          navbar, footer, landing layout, feature cards
│   ├── learn/            dashboard tabs (home, quiz, league, profile) and shared pieces
│   └── require-auth.tsx  route guard: signed-out users go to /login?next=…
├── data/                 static content: subjects, topics, questions, flashcards
├── lib/                  auth, progress, league, formatting helpers, cn()
├── hooks/                use-page-meta (title + description per page)
├── types/                shared types
└── styles/               global stylesheet (app.css: Tailwind + tokens) and landing styles
```

Files use kebab-case (shadcn/ui convention); components and page exports use PascalCase.
Imports use the `@/` alias for `src/`.

## Styling

- **Tailwind classes** in the JSX for most layout and simple components (with shadcn/ui).
- **CSS Modules** for the more detailed screens: each component has a `*.module.css` file next to it
  (e.g. `pages/learn/quiz-page.module.css`), imported as `styles` and used as `styles.answerBtn`
  (class names are camelCased by Vite). Styles are scoped to the component automatically.
- `src/styles/app.css` is the one global stylesheet: it loads Tailwind and the brand tokens.

## Routes

| Path                  | Page                           |
| --------------------- | ------------------------------ |
| `/`                   | Landing                        |
| `/about`, `/privacy`  | About, Privacy & Terms         |
| `/login`, `/signup`, `/forgot-password` | Auth         |
| `/learn`              | Dashboard (`?tab=quiz/league/profile`) |
| `/learn/:subject`     | Topic path for a subject       |
| `/learn/:subject/quiz`| Quiz game (`?topic=` or `?mode=past-paper`) |
| `*`                   | 404                            |

## Deploy

`./deploy.sh` builds `frontend/` and serves `frontend/dist` with nginx in Docker on port 80.
`frontend/nginx.conf` sends every path to `index.html` so client-side routes work on refresh.
