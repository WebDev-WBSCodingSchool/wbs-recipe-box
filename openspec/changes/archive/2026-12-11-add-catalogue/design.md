# Design

## Context

See proposal.md for the motivation and specs/ for the required behavior. Current state of the code this builds on:

- `backend/src/recipes/recipes.routes.ts` declares `GET /mine`, `POST /`, `GET /:id`, `PUT /:id` and `DELETE /:id`. There is no `GET /`. `optionalAuth` and `requireAuth` live in `backend/src/auth/auth.middleware.ts`.
- `backend/src/recipes/recipes.controller.ts` always uses `populate('owner', 'name')`, and the `Recipe` and `User` schemas shape JSON in `toJSON` (`id`, no `_id`, no `__v`), so any `res.json` of populated recipes already meets the Response shape requirement.
- `backend/src/recipes/recipes.model.ts` has one index, `{ owner: 1, createdAt: -1 }`, for `/mine`.
- `frontend/src/data/recipes.ts` has a `request<T>()` helper that turns network failures and non-JSON errors into `ApiError(0, ...)`, plus `errorMessage(error)` for the texts in the Error feedback requirement.
- `frontend/src/pages/MyRecipes.tsx` loads a list with `useEffect` + `useState` and an `ignore` flag, shows `Spinner` while loading, `errorMessage` on failure and an empty-state message. `frontend/src/pages/Home.tsx` is a static placeholder at the index route under `RootLayout`, outside `ProtectedLayout`.
- Tailwind CSS 4 and daisyUI 5 are installed, so `line-clamp-*` utilities and the `card` component classes are available without configuration.

## Goals / Non-Goals

**Goals:**

- The catalogue reuses the existing response shaping, error handling and data-loading pattern, so it adds no new mechanism to either app.
- The catalogue query is served by an index, so it stays cheap as recipes grow.

**Non-Goals:**

- Pagination, a result limit, search or filtering. The endpoint returns every public recipe.
- Sending ingredients and steps less often (a lighter list projection). Cards do not show them, but the response keeps the full recipe shape, as the Response shape requirement states for every recipe endpoint.
- Changing `GET /mine`, `GET /:id` or `MyRecipes`.

## Decisions

### Endpoint (`backend/src/recipes/`)

- Add `getPublicRecipes` to `recipes.controller.ts`: `Recipe.find({ isPublic: true }).sort({ createdAt: -1 }).populate('owner', 'name')`, answered with `res.json(recipes)`. It mirrors `getMyRecipes`, with the visibility filter in place of the owner filter.
- Add `recipesRouter.get('/', getPublicRecipes)` in `recipes.routes.ts` with no auth middleware and no validation: the response does not depend on who asks, and there is no body or param to check. Declare it beside `/mine`, before `/:id`; Express does not match `/` against `/:id`, so the order only keeps the read routes together.
  - Alternative: add `optionalAuth` for consistency with `GET /:id`. Rejected: it costs a session lookup per request and nothing uses `req.user`; the catalogue is the same for everyone.
- Errors, if any, are database failures, which Express 5 forwards from the async handler to `errorHandler` as `{ message }`. No new error paths.

### Index (`recipes.model.ts`)

Add `recipeSchema.index({ isPublic: 1, createdAt: -1 })`, the index the add-recipes design left for this change. It matches the `{ isPublic: true }` filter and the `createdAt` descending sort, so MongoDB reads the catalogue in order without an in-memory sort. Mongoose builds it on startup (`autoIndex` is on by default in this project).

- Alternative: a partial index on `{ createdAt: -1 }` with `partialFilterExpression: { isPublic: true }`. Smaller, but the planner uses it only when the query repeats the filter exactly; the compound index is simpler and the size difference does not matter at this scale.

### Frontend data (`frontend/src/data/recipes.ts`)

Add `export const getPublicRecipes = () => request<Recipe[]>('/api/recipes')` and export it from `src/data/index.ts`. The `request` helper already gives the network message for an unreachable API, so `errorMessage(error)` yields the text the spec requires.

### Home page and card

- Rewrite `src/pages/Home.tsx` to load with `getPublicRecipes()` using the same `useEffect` + `useState` + `ignore` pattern and `LoadResult` shape as `MyRecipes.tsx`: `Spinner` while loading, `<p className='text-error'>{errorMessage(error)}</p>` on failure, an empty-state paragraph ("No public recipes yet.") for `[]`, otherwise a grid of cards. Keep the "Recipe Box" heading.
- Add `src/components/RecipeCard.tsx` (exported from `src/components/index.ts`) taking a `Recipe`. It is a daisyUI `card` wrapped in a `Link` to `/recipes/:id`, so the whole card is one link: `card-title` for the title, the description in a `<p className='line-clamp-3'>` rendered only when non-empty, and "by {owner.name}" in a muted line. The grid is `grid gap-4 sm:grid-cols-2 lg:grid-cols-3`.
  - Alternative: inline the card markup in `Home.tsx`. Rejected only mildly: a component keeps `Home` readable and lets a later "saved recipes" list reuse it. Either is acceptable if the implementer prefers inline.
- No visibility badge on the card: every catalogue recipe is public, so it would carry no information.
- The signed-in user's own public recipes appear like anyone else's; there is no special marking.

## Risks / Trade-offs

- [The catalogue returns every public recipe in one response and grows without bound] → Acceptable for a course project at this scale. Adding `?page`/`limit` later is backwards compatible if the default stays "everything" or the frontend is updated in the same change.
- [The full recipe, including ingredients and steps, is sent for every card] → A few extra kilobytes per recipe. A `select()` projection would break the Response shape requirement's "every recipe has ingredients and steps"; revisit together with pagination if needed.
- [Populate costs one extra query for the owners] → One `$in` lookup on `users` for the whole page, not one per recipe.
- [Two public recipes created in the same millisecond have no defined order] → Harmless for display; if a stable order is ever needed, add `_id: -1` as a tie-breaker to the sort and the index.

## Migration Plan

No data migration: the new index is built on startup and existing recipes already carry `isPublic` and `createdAt`. Deploy the backend before the frontend, since the new home page calls `GET /api/recipes`; until then the old placeholder keeps working. Rollback is removing the `GET /` route and restoring the placeholder `Home.tsx`; the index can stay or be dropped with `db.recipes.dropIndex('isPublic_1_createdAt_-1')`.
