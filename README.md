# Recipe Box

Starter code for the Recipe Box project at WBS Coding School: one repository with an Express API in `backend/` and a React app in `frontend/`. You add the database, authentication and the recipe features yourself, as the project describes.

## Structure

```text
.
├── backend/     Express 5, TypeScript and Zod, from express-ts-template
├── frontend/    React, Vite, React Router, Tailwind CSS and daisyUI
└── README.md
```

Each folder is its own npm project with its own `package.json`. Run every npm command inside the folder it belongs to.

## Setup

You need the latest LTS of Node.js. Open two terminals.

In the first one, start the API:

```bash
cd backend
npm install
npm run dev
```

The API listens on `http://localhost:3000`. `GET /` returns `404` with `{"message":"Not Found"}` until you add routes.

In the second one, start the app:

```bash
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173`. Its development server forwards every request that starts with `/api` to `http://localhost:3000`, so the app calls the API with relative URLs such as `/api/recipes`, and the browser only talks to one origin.

## Environment variables

Only the backend reads env files: `npm run dev` loads `backend/.env.development.local` and `npm start` loads `backend/.env.production.local` when they exist. `.gitignore` excludes every `.env` file. The frontend needs no variables.

## Commands

| Folder      | Command         | What it does                                                       |
| ----------- | --------------- | ------------------------------------------------------------------ |
| `backend/`  | `npm run dev`   | runs the API from the TypeScript source and restarts it on changes |
| `backend/`  | `npm run build` | compiles the API into `backend/dist`                               |
| `backend/`  | `npm start`     | builds and runs the compiled API                                   |
| `frontend/` | `npm run dev`   | starts the development server with the `/api` proxy                |
| `frontend/` | `npm run lint`  | checks the code with oxlint                                        |
| `frontend/` | `npm run build` | type-checks the app and builds it into `frontend/dist`             |

The `allowScripts` field in `frontend/package.json` lists the dependencies whose install scripts have been reviewed. The only entry, `fsevents`, is an optional macOS dependency of Vite.

## Branches

- `main`: the starting point of Recipe Box, part 1.
- `part-1`: a finished part 1, with its `openspec/` folder. Start part 2 from it if your own part 1 isn't finished.
