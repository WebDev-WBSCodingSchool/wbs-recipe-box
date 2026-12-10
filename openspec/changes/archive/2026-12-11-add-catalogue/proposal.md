# Proposal

## Why

Users can now write public recipes, but nobody else can find them: a public recipe is only reachable by someone who already knows its URL, and the home page `/` still says "Public recipes will appear here." This change adds the public catalogue, so anyone, signed in or not, can browse every public recipe from the home page.

## What Changes

- Add `GET /api/recipes` to the recipes API (FR017, catalogue part): it answers every public recipe from every user, newest first, to anyone including signed-out visitors. Private recipes are never included, not even the requester's own. Each recipe has the same response shape as the other recipe endpoints (`id`, owner as `{ id, name }`, no email).
- Replace the placeholder on `/` with the catalogue (FR019): one card per public recipe showing its title, description and owner's name, linking to `/recipes/:id`, without signing in. The page shows a loading indicator, an empty-state message when there are no public recipes, and a clear message when loading fails.
- Document the new endpoint in the "Recipes API" section of `README.md`.
- Out of scope: pagination, search and filtering of the catalogue, and saving other users' recipes. The catalogue returns every public recipe in one response.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `recipes-api`: adds a requirement for the public catalogue endpoint `GET /api/recipes` (who can call it, which recipes it returns and in what order).
- `recipes-ui`: adds requirements for the catalogue on `/` (Catalogue, Catalogue cards, Catalogue states) (cards with title, description and owner name, link to the recipe page, loading, empty and error states, reachable signed out).

## Impact

- **backend/**: a new `getPublicRecipes` handler in `src/recipes/recipes.controller.ts`, a `GET /` route without authentication in `src/recipes/recipes.routes.ts`, and an `{ isPublic: 1, createdAt: -1 }` index on the recipe schema in `src/recipes/recipes.model.ts`.
- **frontend/**: a `getPublicRecipes` function in `src/data/recipes.ts` (exported from `src/data/index.ts`), and `src/pages/Home.tsx` rewritten to load and show the catalogue as cards. Possibly a small `RecipeCard` component in `src/components/`.
- **API**: one new public, read-only endpoint. No existing endpoint changes; `GET /api/recipes/mine` and `GET /api/recipes/:id` keep their behavior.
- **Data**: a new index on the `recipes` collection, built by Mongoose on startup. No migration and no change to stored documents.
- **Dependencies**: none.
