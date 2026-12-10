# Recipe Box

A finished part 1 of the Recipe Box project at WBS Coding School: one repository with an Express API in `backend/` and a React app in `frontend/`. Authentication with Better Auth, recipes, the public catalogue and the collection are built, and `openspec/` holds the specs and the three archived changes. Start part 2 from here if your own part 1 isn't finished.

## Structure

```text
.
├── backend/     Express 5, TypeScript and Zod, from express-ts-template
├── frontend/    React, Vite, React Router, Tailwind CSS and daisyUI
├── openspec/    specs and archived changes for both folders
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

The API listens on `http://localhost:3000` once `backend/.env.development.local` exists (see below). `GET /api/recipes` returns the public recipes, `[]` on an empty database.

In the second one, start the app:

```bash
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173`. Its development server forwards every request that starts with `/api` to `http://localhost:3000`, so the app calls the API with relative URLs such as `/api/recipes`, and the browser only talks to one origin.

## Environment variables

Only the backend reads env files: `npm run dev` loads `backend/.env.development.local` and `npm start` loads `backend/.env.production.local` when they exist. `.gitignore` excludes every `.env` file. The frontend needs no variables.

Create `backend/.env.development.local` before you start the API:

```bash
MONGO_URI=mongodb://localhost:27017
BETTER_AUTH_SECRET=<a random value from openssl rand -base64 32>
BETTER_AUTH_URL=http://localhost:3000
```

`MONGO_URI` is your local MongoDB or Atlas connection string. `DB_NAME` (default `recipe-box`), `PORT` (default `3000`) and `SPA_ORIGIN` (default `http://localhost:5173`) are optional.

## Recipes API

Every recipe response uses `id` instead of `_id`, has no `__v`, and shows its owner as `{ "id", "name" }`, never with an email. Every error is answered as `{ "message": "..." }`. Authentication is checked before validation, so a signed-out request gets `401` even when its body or id is invalid.

| Method   | Path                | Who can call it                                         | Status codes                                                     |
| -------- | ------------------- | ------------------------------------------------------- | ---------------------------------------------------------------- |
| `GET`    | `/api/recipes`      | anyone (every public recipe, newest first)              | `200`                                                            |
| `GET`    | `/api/recipes/mine` | signed-in users (their own recipes, newest first)       | `200`, `401`                                                     |
| `POST`   | `/api/recipes`      | signed-in users (the owner is the signed-in user)       | `201`, `400` invalid body, `401`                                 |
| `GET`    | `/api/recipes/:id`  | anyone for a public recipe, the owner for a private one | `200`, `400` malformed id, `404` missing, or private and not yours |
| `PUT`    | `/api/recipes/:id`  | the owner (replaces every editable field)               | `200`, `400`, `401`, `403` not the owner, `404`                  |
| `DELETE` | `/api/recipes/:id`  | the owner                                               | `204`, `400` malformed id, `401`, `403` not the owner, `404`     |

A recipe body is `{ "title", "description"?, "ingredients": [{ "name", "quantity", "unit"? }], "steps": [string], "isPublic"? }`: the title, every ingredient name and every step must be non-empty, every `quantity` a number greater than zero, and `ingredients` and `steps` need at least one entry. `description` defaults to `""` and `isPublic` to `false`.

## Collection API

A signed-in user's collection holds other users' public recipes that they saved, each at most once. Every route needs a signed-in user and checks authentication before validation, and recipes come back in the same shape as in the recipes API.

| Method   | Path                         | Who can call it                                                         | Status codes                                                                                 |
| -------- | ---------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `GET`    | `/api/collection`            | signed-in users (their saved recipes, newest save first)                | `200`, `401`                                                                                 |
| `POST`   | `/api/collection/:recipeId`  | signed-in users, for another user's public recipe                       | `201` saved, `200` already saved, `400` malformed id, `401`, `403` your own recipe, `404` missing, or private and not yours |
| `DELETE` | `/api/collection/:recipeId`  | signed-in users (removes it from their own collection)                  | `204` even when it was not saved, `400` malformed id, `401`                                  |

When the owner deletes a recipe or makes it private, it is removed from every collection; making it public again does not restore it, so users have to save it again.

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
