# Proposal

## Why

Recipe Box has authentication but nothing to keep: a signed-in user cannot store a single recipe. This change adds the core of the product, letting each user write, edit and delete their own recipes and decide whether each one is public or private, so the public catalogue and saving can be built on top of it in later changes.

## What Changes

- Add a recipe model in the backend (FR011): `title`, `description`, `ingredients` (`{ name, quantity, unit }`, at least one), `steps` (at least one), `isPublic` (default `false`), `owner` (set from the session), and timestamps.
- Add the recipes API without the catalogue (FR017): `GET /api/recipes/mine`, `POST /api/recipes`, `GET /api/recipes/:id`, `PUT /api/recipes/:id`, `DELETE /api/recipes/:id`.
- Shape every recipe response (FR013): `id` instead of `_id`, and the owner as `{ id, name }`, never with an email.
- Enforce ownership (FR014): signed-out visitors get `401` on writes, other users get `403`.
- Enforce visibility (FR015): a private recipe answers `404` to anyone but its owner.
- Validate bodies and the `:id` param with Zod and answer invalid input with `400` and a readable message (FR023).
- Add the recipe page `/recipes/:id` (FR020) with Edit and Delete buttons for the owner only.
- Add the protected `/my-recipes` list with public/private badges, and the form at `/my-recipes/new` and `/my-recipes/:id/edit` with add/remove rows for ingredients and steps and a public switch (FR021).
- Apply the same validation rules in the form and show clear messages for validation, permission, not-found and network errors (FR023).
- Out of scope: `GET /api/recipes` (the public catalogue), the `/` page listing recipes, and saving other users' recipes. They come in later changes.

## Capabilities

### New Capabilities

- `recipes-api`: the recipe data contract and the HTTP API for creating, reading, updating and deleting recipes, with response shaping, ownership, visibility and validation rules.
- `recipes-ui`: the recipe page, the My Recipes list and the create/edit form in the React app, with their access rules and error feedback.

### Modified Capabilities

None. No specs exist yet; authentication was built before OpenSpec was set up.

## Impact

- **backend/**: new `src/recipes/` feature folder (model, schemas, controller, routes); a route mounted under `/api/recipes` in `src/app.ts`; an optional-session middleware next to `requireAuth` in `src/auth/`; a params validation middleware in `src/middleware/`; response shaping on the `User` model so a populated owner shows only `id` and `name`.
- **frontend/**: new recipe data functions and Zod schemas in `src/data/`; new pages `RecipeDetail`, `MyRecipes` and `RecipeForm`; new routes in `src/App.tsx`; a "My recipes" link in `RootLayout` for signed-in users.
- **Dependencies**: `zod` is added to `frontend/package.json` (it is already in the backend).
- **Data**: a new `recipes` MongoDB collection. No migration; existing users and sessions are untouched.
