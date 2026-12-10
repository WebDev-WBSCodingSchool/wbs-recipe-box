# Design

## Context

See proposal.md for the motivation and specs/ for the required behavior. Current state of the code this builds on:

- `backend/src/app.ts` mounts Better Auth on `/api/auth/*splat`, then `express.json()`, then `notFoundHandler` and `errorHandler`. No feature routers exist yet.
- `backend/src/auth/auth.middleware.ts` has `requireAuth`, which calls `next()` with a `401` error when there is no session and otherwise sets `req.user` (Better Auth's user, whose `id` is the hex string of the user document's ObjectId).
- `backend/src/middleware/validateBody.ts` validates `req.body` with a `ZodObject` and answers `400` with `z.prettifyError(...)`. There is no params validation yet.
- `backend/src/users/users.model.ts` maps the Better Auth `user` collection with `name` and `email`, and has no JSON shaping.
- `frontend/` has no data fetching beyond `authClient`, no `zod` dependency, and pages that keep form state with `useState` (see `AuthForm.tsx`). `ProtectedLayout` redirects signed-out visitors to `/login`.

## Goals / Non-Goals

**Goals:**

- One place in each app defines the recipe rules (backend `recipes.schemas.ts`, frontend `src/data/recipes.schemas.ts`), with the same constraints and messages.
- Response shaping happens in the models, so no controller can forget to strip `_id`, `__v` or an email.
- Ownership and visibility checks live in the controller next to the query, with one fixed order: authenticate → validate → find (404) → owner check (403 / hidden 404).

**Non-Goals:**

- `GET /api/recipes` (catalogue), pagination, search, images, saving recipes. The model and response shape are designed so they can be added without changes.
- A shared package for schemas between `backend/` and `frontend/`.
- A data-fetching library (React Query, SWR) or a form library on the frontend.

## Decisions

### Recipe model (`backend/src/recipes/recipes.model.ts`)

- `ingredients` is an array of a sub-schema `{ name: String (required), quantity: Number (required, min > 0), unit: String }` declared with `{ _id: false, id: false }`, so ingredients carry no ids of their own. Steps are `[String]`. Mongoose arrays keep insertion order, which gives the "order preserved" requirement for free.
- `owner: { type: Schema.Types.ObjectId, ref: 'User', required: true }`, `isPublic: { type: Boolean, default: false }`, `description: { type: String, default: '' }`, and `{ timestamps: true }`.
- An index on `{ owner: 1, createdAt: -1 }` serves `GET /mine` (owner filter, newest first). The later catalogue will want `{ isPublic: 1, createdAt: -1 }`; it is not added now.
- The Mongoose validators duplicate the essential constraints as a last line of defence; Zod is the user-facing validation.

### Response shaping in `toJSON`

Both `Recipe` and `User` schemas get `toJSON: { virtuals: true, versionKey: false, transform: (_doc, ret) => { delete ret._id; } }`. Controllers always `populate('owner', 'name')`, so a populated owner serialises as `{ id, name }` and the email is never loaded at all.

- Alternative: a `toRecipeDTO()` mapper in the controller. Rejected: it has to be remembered on every response, while `toJSON` applies to every `res.json` automatically, and the `User` transform will be reused by later features.
- Selecting only `name` in `populate` (rather than removing `email` in the transform) means the email never leaves the database query.

### Optional session for public reads

`GET /api/recipes/:id` must work signed out but still know who the owner is. Add `optionalAuth` next to `requireAuth` in `src/auth/auth.middleware.ts`: it reads the session the same way and sets `req.user` when there is one, and calls `next()` without an error when there is none. Both share one small `getSessionUser(req)` helper.

- Alternative: call `auth.api.getSession` inside the controller. Rejected: it mixes auth into the controller and duplicates the header plumbing.

### Validation

- `backend/src/recipes/recipes.schemas.ts` exports `recipeInputSchema` and `recipeParamsSchema`:
  - `title: z.string().trim().min(1, 'Title is required')`, `description: z.string().trim().default('')`.
  - `ingredients: z.array(z.object({ name: z.string().trim().min(1, 'Ingredient name is required'), quantity: z.number('Quantity must be a number').positive('Quantity must be greater than zero'), unit: z.string().trim().optional() })).min(1, 'Add at least one ingredient')`. An empty `unit` is normalised to `undefined` so it is not stored.
  - `steps: z.array(z.string().trim().min(1, 'Steps cannot be empty')).min(1, 'Add at least one step')`.
  - `isPublic: z.boolean().default(false)`.
  - `z.object` strips unknown keys by default, so an `owner` in the body is dropped before the controller runs.
  - `recipeParamsSchema = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid recipe id') })`.
- Add `validateParams(schema)` to `src/middleware/` beside `validateBody`, with the same `400` + `z.prettifyError` behaviour, exported from `#middleware`. It validates only and does not reassign `req.params`.
- `PUT` reuses `recipeInputSchema`: it replaces the editable fields, which matches the form always sending the whole recipe. No partial-update (PATCH) schema.

### Routes and middleware order (`recipes.routes.ts`)

```text
GET    /mine  requireAuth                                     → getMyRecipes
POST   /      requireAuth  validateBody(input)                → createRecipe   (201)
GET    /:id   optionalAuth validateParams(params)             → getRecipe
PUT    /:id   requireAuth  validateParams  validateBody(input)→ updateRecipe
DELETE /:id   requireAuth  validateParams                     → deleteRecipe   (204)
```

The router is mounted with `app.use('/api/recipes', recipesRouter)` after `express.json()` and before `notFoundHandler`. `/mine` is declared before `/:id` so it is never read as an id. Putting `requireAuth` first gives `401` before any `400`, as the spec requires.

### Ownership and visibility in the controller

- Read: `findById(id).populate('owner', 'name')`; if missing, or `!isPublic` and the requester is not the owner, throw `404 'Recipe not found'`. The same message for both cases means a private recipe is indistinguishable from a missing one.
- Update/delete: `findById(id)` (unpopulated); missing → `404`; `!recipe.owner.equals(req.user.id)` → `403 'You can only change your own recipes'`. Update assigns the validated fields and calls `save()` (runs Mongoose validators and bumps `updatedAt`), then populates the owner and answers `200`. Delete calls `deleteOne()` and answers `204`.
- Another user's **private** recipe answers `403` on `PUT`/`DELETE`, as FR014 states for "other users", and `404` on `GET`, as FR015 states for visibility. This is a deliberate reading of the two requirements; see Risks.
- Errors are thrown as `new Error(message, { cause: { status } })`, which Express 5 forwards from async handlers to `errorHandler`.

### Frontend data layer (`frontend/src/data/recipes.ts`)

- Types `Ingredient`, `Recipe` (with `owner: { id: string; name: string }`) and `RecipeInput`.
- One `request<T>(url, init)` helper wraps `fetch`: a thrown `TypeError` (no response) becomes `ApiError(0, 'Could not reach the server. Check your connection and try again.')`; a non-OK response becomes `ApiError(status, body.message)`; `204` returns `undefined`. Exported functions: `getMyRecipes`, `getRecipe`, `createRecipe`, `updateRecipe`, `deleteRecipe`.
- `errorMessage(error)` maps an `ApiError` to the texts in the spec (`401` → "Your session has expired. Please sign in again.", `403` → "You can only change your own recipes", `404` → "Recipe not found", `400`/other → the server's message). Pages use it so the wording stays consistent.
- Exported from `src/data/index.ts` next to `authClient`.

### Frontend validation (`frontend/src/data/recipes.schemas.ts`)

Add `zod` to `frontend/package.json` and copy the backend input schema with the same messages. The form keeps quantities as strings while typing; on submit it converts each with `Number(value)` (so an empty field becomes `0` and fails `positive()`), runs `safeParse`, and maps each issue's `path` (for example `['ingredients', 1, 'quantity']`) to a field error shown under that input.

- Alternative: share one schema file between the two projects. Rejected: `backend/` and `frontend/` are separate npm projects with different module settings and build tools, and importing across them would couple both builds. Duplication is a few lines; a task compares them before finishing.

### Pages and routes

- `src/pages/RecipeDetail.tsx` at `recipes/:id` under `RootLayout` (public). Shows Edit/Delete when `session?.user.id === recipe.owner.id`. Delete uses `window.confirm`, then `navigate('/my-recipes')`.
- `src/pages/MyRecipes.tsx` at `my-recipes`, and `src/pages/RecipeForm.tsx` at `my-recipes/new` and `my-recipes/:id/edit`, all inside the existing `ProtectedLayout` route, which handles the redirect to `/login`.
- `RecipeForm` is one component; the presence of `:id` selects edit mode, which loads the recipe and refuses to render the form when the owner is not the signed-in user.
- Ingredient and step rows each carry a client-only `key` from `crypto.randomUUID()`, so removing a middle row does not shift input state between rows (index keys would). Keys are dropped before sending.
- Loading state uses the same `loading loading-spinner` markup as `ProtectedLayout`; badges use daisyUI `badge badge-success` / `badge badge-ghost`; the switch is a daisyUI `toggle`.
- `RootLayout` gets a `NavLink` to `/my-recipes` for signed-in users.
- Data loading uses `useEffect` + `useState` with an `ignore` flag in the cleanup, which is enough for three pages and avoids a new dependency.

## Risks / Trade-offs

- [A `403` on `PUT`/`DELETE` reveals that a private recipe with a known id exists] → Ids are random 24-hex ObjectIds that are never listed to other users, so this only confirms an id the caller already has. If the project prefers to hide it, change the update/delete check to answer `404` when the recipe is private and not owned; that is a one-line controller change plus a spec edit.
- [Backend and frontend schemas drift apart] → Same file name and same messages on both sides, and a task to diff the rules before the change is done. The server remains authoritative: anything the form misses is still rejected with `400` and shown.
- [`window.confirm` is plain compared to the daisyUI UI] → Acceptable for now; it is accessible and blocking. It can be swapped for a daisyUI modal later without changing behavior.
- [Populating the owner on every read costs a second query] → One extra lookup per request at this scale; the catalogue change can revisit with `lean()` and projections if needed.
- [A session that expires while the form is open answers `401` on save] → The form keeps its values and shows a sign-in message, so the user can sign in in another tab and retry.

## Migration Plan

No data migration: the `recipes` collection is created on first insert. Deploy the backend before the frontend, since the new pages call the new routes. Rollback is removing the `/api/recipes` mount and the new routes in `App.tsx`; stored recipes stay in the collection untouched.
