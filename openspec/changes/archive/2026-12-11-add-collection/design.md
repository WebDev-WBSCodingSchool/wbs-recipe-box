# Design

## Context

See proposal.md for the motivation and specs/collection-api and specs/collection-ui for the required behavior.

The backend has one feature folder, `backend/src/recipes/`, with a `Recipe` model whose `toJSON` already removes `_id` and `__v`, and whose owner is populated with `populate('owner', 'name')` so the `User` model's `toJSON` gives `{ id, name }` with no email. `requireAuth` sets `req.user` (its `id` is a string), `validateParams` answers `400` from a Zod schema, and controllers throw `new Error(message, { cause: { status } })` for `errorHandler`. `recipesRouter` puts authentication before validation on every route.

The frontend calls the API through one private `request` helper in `frontend/src/data/recipes.ts`, which turns failures into `ApiError` and network failures into the standard network message; `errorMessage` maps statuses to the texts of the recipes Error feedback requirement. Pages load data with a `useEffect` and an `ignore` flag (`MyRecipes`, `RecipeDetail`), and protected pages sit under `ProtectedLayout`.

## Goals / Non-Goals

**Goals:**
- A new `collection` feature folder that follows the `recipes` one file for file.
- Saves that stay consistent with recipe visibility without changing any recipes API response.
- Reuse the existing response shape, error handling and data helpers instead of adding parallel ones.

**Non-Goals:**
- Showing saved state or save counts in the catalogue (`/`) or on `/my-recipes`.
- Pagination of the collection.
- Notifying users when a saved recipe leaves their collection.
- Transactions across recipes and saves (see Risks).

## Decisions

### 1. A `Save` model in `backend/src/collection/collection.model.ts`
Fields `userId` (ObjectId, ref `User`, required) and `recipeId` (ObjectId, ref `Recipe`, required), with `timestamps: true` so `createdAt` orders the list, stored in the `saves` collection (`collection: 'saves'`). Indexes: a unique `{ userId: 1, recipeId: 1 }` that enforces one save per pair (FR012), and `{ userId: 1, createdAt: -1 }` for listing newest first. `ref` takes the `User` and `Recipe` models themselves, as the recipe model does, so they are registered before populate.
*Alternative:* an array of recipe ids on the user document. Rejected: the `user` collection belongs to Better Auth, an array cannot be made unique per pair by an index, and removing a recipe from every user would mean updating many user documents.

### 2. Idempotent save with an upsert
`saveRecipe` first loads the recipe: missing, or private and not the user's → `404` (the same message, "Recipe not found", so a private recipe is indistinguishable from a missing one); owned by the user → `403` "You cannot save your own recipe". The owner check runs before the visibility check so the user's own private recipe gets `403`, as the spec says. It then runs `Save.updateOne({ userId, recipeId }, { $setOnInsert: { userId, recipeId } }, { upsert: true })` and answers `201` when `upsertedCount` is `1`, else `200`, with the recipe populated as in the recipes controller. Two simultaneous first saves can both try to insert; the unique index rejects one with error code `11000`, which is caught and answered `200`.
*Alternatives:* `findOne` then `create` (racy without the catch, and two queries); `create` and catch `11000` (works, but uses an error for the normal "already saved" path). The upsert answers both cases in one query.

### 3. List by populating with a visibility match
`getCollection` runs `Save.find({ userId }).sort({ createdAt: -1 }).populate({ path: 'recipeId', match: { isPublic: true }, populate: { path: 'owner', select: 'name' } })`, drops saves whose `recipeId` populated to `null` (deleted or private) and answers the recipes. Because the items are `Recipe` documents, the existing `toJSON` and the owner populate give exactly the recipes API shape.
*Alternative:* an aggregation with `$lookup`. Rejected: it bypasses the models' `toJSON`, so `_id`, `__v` and the owner's email would have to be stripped by hand.

### 4. Saves removed in the recipes controller when a recipe leaves the catalogue
`deleteRecipe` calls `Save.deleteMany({ recipeId })` after deleting the recipe, and `updateRecipe` does the same after saving when the new `isPublic` is `false`. This is a hard removal, so making the recipe public again does not restore it (spec: "Recipe made public again"). The visibility `match` in decision 3 stays as a safety net: if the second write fails, or a recipe is changed outside the API, the stale save is hidden instead of leaking a private recipe.
*Alternatives:* filter on read only (rejected: a recipe made public again would silently reappear, and saves of deleted recipes would pile up); Mongoose `post('save')`/`post('deleteOne')` hooks on the recipe schema (rejected: hidden side effects, and `recipes.model.ts` importing the save model while the save model references `Recipe` creates an import cycle). The import direction `recipes.controller.ts → collection.model.ts → recipes.model.ts` has no cycle.

### 5. Remove is always `204`
`removeSavedRecipe` runs `Save.deleteOne({ userId, recipeId })` and answers `204` without loading the recipe, so a user can clean up a save even if the recipe is already gone, and a repeated click is harmless.

### 6. Routes and params
`collection.schemas.ts` exports `collectionParamsSchema` (`recipeId` matching `/^[a-f\d]{24}$/i`, message "Invalid recipe id"). `collection.routes.ts` declares `get('/', requireAuth, getCollection)`, `post('/:recipeId', requireAuth, validateParams(collectionParamsSchema), saveRecipe)` and `delete('/:recipeId', requireAuth, validateParams(collectionParamsSchema), removeSavedRecipe)`; `app.ts` mounts it at `/api/collection`. `userId` always comes from `req.user.id`.

### 7. Frontend data in `frontend/src/data/collection.ts`
`getCollection()`, `saveRecipe(id)` and `removeSavedRecipe(id)`, built on the same `request` helper, which `recipes.ts` now exports (it stays out of `data/index.ts`). Errors come back as `ApiError` and pages show them with the existing `errorMessage`, so the texts match the recipes Error feedback requirement.
*Alternative:* add the functions to `recipes.ts`. Rejected to keep the data layer organised by feature like the backend.

### 8. Saved state on the recipe page from `GET /api/collection`
When the session is loaded, the user is signed in and is not the owner, `RecipeDetail` calls `getCollection()` and checks whether the recipe's id is in it. Until that answer arrives no button is shown; if it fails, the error message is shown in the existing `actionError` spot. Save and Remove set a `saving` flag that disables the button and flip the saved state only after the request succeeds.
*Alternatives:* an `isSaved` field on `GET /api/recipes/:id` (rejected: changes the recipes API response shape for every caller) or a `GET /api/collection/:recipeId` endpoint (rejected: not in FR018). Loading the whole collection is fine at this app's scale.

### 9. `/collection` page follows `MyRecipes`
`frontend/src/pages/Collection.tsx` uses the same load pattern, `Spinner`, empty state ("You have no saved recipes yet." with a link to `/`), and a list of rows with the title as a `Link`, "by {owner.name}" and a small Remove button. A `removingId` state disables the clicked button; on success the recipe is filtered out of local state, on failure an error line is shown and the list is unchanged. It is routed at `collection` inside `ProtectedLayout`, and `RootLayout` gets a "My collection" `NavLink` next to "My recipes".

## Risks / Trade-offs

- [Deleting a recipe and its saves are two writes without a transaction] → If the second write fails, the read-time `match` in decision 3 keeps the recipe out of every collection; the orphaned save is harmless and is removed if the user clicks Remove.
- [The recipe page downloads the whole collection to know one boolean] → Acceptable for personal collections at this scale; a per-recipe status endpoint can be added later without changing these specs' behavior.
- [Saved state can go stale when another tab changes it] → Save and Remove are both idempotent on the server, so clicking a stale button leaves the collection in the state the label promised.
- [Populate with `match` costs one extra query per list] → The list is bounded by one user's saves and served by the `{ userId, createdAt }` index.

## Migration Plan

No existing data changes. Mongoose creates the `saves` collection and its indexes when the backend starts. To roll back, remove the `/api/collection` mount and the `Save.deleteMany` calls in the recipes controller, revert the frontend files, and drop the `saves` collection.
