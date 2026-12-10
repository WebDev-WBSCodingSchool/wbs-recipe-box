# Tasks

## 1. Backend foundations

- [x] 1.1 Add `toJSON: { virtuals: true, versionKey: false, transform }` removing `_id` to the `User` schema in `backend/src/users/users.model.ts`, and verify `npm run build` in `backend/` passes
- [x] 1.2 Add `optionalAuth` beside `requireAuth` in `backend/src/auth/auth.middleware.ts`, both using one shared session helper, and verify `npm run build` passes and `requireAuth` still answers `401` to `curl -i localhost:3000/api/recipes/mine` once routes exist (checked again in 2.6)
- [x] 1.3 Add `validateParams(schema)` in `backend/src/middleware/validateParams.ts`, export it from `backend/src/middleware/index.ts`, and verify `npm run build` passes
- [x] 1.4 Create `backend/src/recipes/recipes.model.ts` with the ingredient sub-schema (`_id: false`, `id: false`), `owner` ref `User`, `isPublic` default `false`, `description` default `''`, timestamps, the `{ owner: 1, createdAt: -1 }` index and the same `toJSON` shaping, and verify `npm run build` passes
- [x] 1.5 Create `backend/src/recipes/recipes.schemas.ts` with `recipeInputSchema` and `recipeParamsSchema` using the rules and messages in design.md, and verify `npm run build` passes

## 2. Recipes API

- [x] 2.1 Implement `createRecipe` and `getMyRecipes` in `backend/src/recipes/recipes.controller.ts` (owner from `req.user.id`, populate `owner` with `name`, newest first), and verify with `npm run build`
- [x] 2.2 Implement `getRecipe` with the visibility rule (missing or private-and-not-owner → `404 'Recipe not found'`), and verify with `npm run build`
- [x] 2.3 Implement `updateRecipe` and `deleteRecipe` with the find → `404` → owner check → `403` order, `save()` for update (`200`) and `deleteOne()` for delete (`204`), and verify with `npm run build`
- [x] 2.4 Create `backend/src/recipes/recipes.routes.ts` with the middleware order from design.md (`/mine` before `/:id`, auth before validation) and mount it at `/api/recipes` in `backend/src/app.ts` before `notFoundHandler`; verify `npm run build` passes and `npm run dev` starts
- [x] 2.5 With `npm run dev`, register two users (A and B) through `/api/auth/sign-up/email`, keep their cookies with `curl -c/-b`, and verify by curl every "Recipe data", "Response shape", "Create a recipe" and "List my recipes" scenario in `specs/recipes-api/spec.md` (defaults, owner from session, order preserved, no `_id`/`__v`/`email`, `201`, `200 []`, own recipes only)
- [x] 2.6 Verify by curl every "Validation", "Error responses", "Read a recipe", "Update a recipe" and "Delete a recipe" scenario with A, B and no cookie: `400` for empty title, empty arrays, `quantity` `0`/negative/string and a malformed id; `401` before `400` when signed out; `404` for B and signed-out on A's private recipe; `403` for B on `PUT`/`DELETE`; `204` then `404` after A deletes; every error body is `{ "message": ... }`
- [x] 2.7 Add a "Recipes API" section to `README.md` listing the five endpoints, who can call them and their status codes, and verify it matches the routes in `recipes.routes.ts`

## 3. Frontend data layer

- [x] 3.1 Add `zod` to `frontend/` with `npm install zod` and verify it appears in `frontend/package.json` and `npm run build` passes
- [x] 3.2 Create `frontend/src/data/recipes.schemas.ts` mirroring the backend input schema and messages, and verify by diffing the rules against `backend/src/recipes/recipes.schemas.ts` that every constraint and message matches
- [x] 3.3 Create `frontend/src/data/recipes.ts` with the `Recipe`/`RecipeInput` types, `ApiError`, the `request` helper (network `TypeError` → status `0`, non-OK → server message, `204` → `undefined`), the five API functions and `errorMessage`, export them from `frontend/src/data/index.ts`, and verify `npm run build` and `npm run lint` pass

## 4. Recipe page

- [x] 4.1 Create `frontend/src/pages/RecipeDetail.tsx` (loading spinner, title, description, owner name, ordered ingredients, numbered steps, public/private badge for the owner, "Recipe not found" with a link to `/` on `404`/`400`, network message on status `0`), add the `recipes/:id` route under `RootLayout` in `App.tsx`, and verify `npm run build` passes
- [x] 4.2 Add owner-only Edit (link to `/my-recipes/:id/edit`) and Delete (`window.confirm`, then `navigate('/my-recipes')`, error shown in place on failure) to `RecipeDetail`, and verify `npm run build` passes
- [x] 4.3 In the browser, verify every "Recipe page" and "Owner actions on the recipe page" scenario in `specs/recipes-ui/spec.md`: signed out on a public recipe (no buttons), A on own private recipe (badge, buttons), B on A's public recipe (no buttons), B and signed out on A's private recipe and on a malformed id ("Recipe not found"), A cancels then confirms delete

## 5. My Recipes and the recipe form

- [x] 5.1 Create `frontend/src/pages/MyRecipes.tsx` (newest first, title links, "Public"/"Private" badges, link to `/my-recipes/new`, empty state, error messages), add the `my-recipes` route inside `ProtectedLayout`, add a "My recipes" `NavLink` for signed-in users in `RootLayout.tsx`, and verify `npm run build` passes
- [x] 5.2 Create `frontend/src/pages/RecipeForm.tsx` for create mode: title, description, ingredient rows (name, quantity, unit) and step rows with stable `crypto.randomUUID()` keys, add/remove buttons with remove disabled on the last row, public `toggle` off by default, and `createRecipe` then `navigate('/recipes/:id')`; add the `my-recipes/new` route inside `ProtectedLayout`; verify `npm run build` passes
- [x] 5.3 Add client validation to `RecipeForm` with the frontend schema (quantities converted with `Number`, issues mapped by `path` to per-field messages, no request on failure, values kept), and verify `npm run build` passes
- [x] 5.4 Add edit mode to `RecipeForm` for `my-recipes/:id/edit` (load and prefill, "Recipe not found" on `404`, "You can only edit your own recipes" when the owner is not the signed-in user, `updateRecipe` on submit), add the route inside `ProtectedLayout`, and verify `npm run build` and `npm run lint` pass
- [x] 5.5 Show `errorMessage(error)` for failed loads, saves and deletes in `RecipeForm` and `MyRecipes`, keeping entered values, and verify `npm run build` passes
- [x] 5.6 In the browser, verify every "My Recipes list", "Recipe form", "Form validation" and "Error feedback" scenario in `specs/recipes-ui/spec.md` with users A and B and signed out: badges, own recipes only, empty state, redirect to `/login` on all three protected URLs, create with ordered rows, add/remove rows, disabled last remove button, edit, B on A's edit URLs, empty title/zero quantity/empty step blocked, a `400` from the server shown (for example by sending a body the form allows but the server rejects, or with the request edited in DevTools), network failure with the backend stopped, and `401` after signing out in another tab

## 6. Integration check

- [x] 6.1 Run `npm run build` in `backend/` and in `frontend/` and `npm run lint` in `frontend/`, and verify all three succeed with no errors
- [x] 6.2 Run `openspec validate add-recipes --strict` and verify it reports the change as valid
