# Tasks

## 1. Catalogue API

- [x] 1.1 Add the `{ isPublic: 1, createdAt: -1 }` index to the recipe schema in `backend/src/recipes/recipes.model.ts`, and verify `npm run build` in `backend/` passes
- [x] 1.2 Add `getPublicRecipes` to `backend/src/recipes/recipes.controller.ts` (`{ isPublic: true }`, newest first, `populate('owner', 'name')`), add `recipesRouter.get('/', getPublicRecipes)` without auth or validation in `backend/src/recipes/recipes.routes.ts` before `/:id`, and verify `npm run build` passes and `npm run dev` starts
- [x] 1.3 With `npm run dev` and users A and B (cookies kept with `curl -c/-b`), verify by curl every "Public catalogue" scenario in `specs/recipes-api/spec.md`: `200 []` with no public recipes; signed out, as A and as B, the array holds both users' public recipes and none of A's private ones; a newer public recipe comes first; after A sets `isPublic: false` on a recipe it is gone; every item has `id`, no `_id`/`__v`, `owner` is `{ id, name }` and the body has no `email`
- [x] 1.4 With `npm run dev`, verify by curl that `GET /api/recipes/mine` and `GET /api/recipes/:id` still answer as before (A's `/mine` lists public and private, signed-out `/mine` is `401`, a private recipe is `404` to B)
- [x] 1.5 Add `GET /api/recipes` (anyone, every public recipe, newest first, `200`) to the "Recipes API" table in `README.md`, and verify the table matches the routes in `recipes.routes.ts`

## 2. Catalogue page

- [x] 2.1 Add `getPublicRecipes` to `frontend/src/data/recipes.ts`, export it from `frontend/src/data/index.ts`, and verify `npm run build` in `frontend/` passes
- [x] 2.2 Create `frontend/src/components/RecipeCard.tsx` (daisyUI `card` wrapped in a `Link` to `/recipes/:id`, title, description with `line-clamp-3` only when non-empty, "by {owner.name}"), export it from `frontend/src/components/index.ts`, and verify `npm run build` passes
- [x] 2.3 Rewrite `frontend/src/pages/Home.tsx` to load `getPublicRecipes()` with the `MyRecipes` pattern (`Spinner`, `errorMessage` on failure, "No public recipes yet." when empty, responsive grid of `RecipeCard`s), keeping the "Recipe Box" heading, and verify `npm run build` and `npm run lint` pass
- [x] 2.4 In the browser, verify every scenario of the "Catalogue", "Catalogue cards" and "Catalogue states" requirements in `specs/recipes-ui/spec.md` signed out, as A and as B: cards with title, description and owner name for both users' public recipes; newest first; clicking a card opens `/recipes/:id`; A's private recipe has no card even for A; a recipe with an empty description shows no description text; a long description is cut to three lines; the empty-state message with no public recipes; the network message with the backend stopped; the spinner while loading (for example with network throttling in DevTools)

## 3. Integration check

- [x] 3.1 Run `npm run build` in `backend/` and in `frontend/` and `npm run lint` in `frontend/`, and verify all three succeed with no errors
- [x] 3.2 Run `openspec validate add-catalogue --strict` and verify it reports the change as valid
- [x] 3.3 Update the `## Purpose` of `openspec/specs/recipes-api/spec.md` and `openspec/specs/recipes-ui/spec.md` to mention that anyone can browse the public catalogue (both currently describe signed-in users only), then run `openspec validate --specs --strict` and verify this change adds no new issue: the only issues reported are the existing long-requirement warnings on "Recipe data" in `recipes-api` and "Recipe form" in `recipes-ui`, which this change leaves as they are
