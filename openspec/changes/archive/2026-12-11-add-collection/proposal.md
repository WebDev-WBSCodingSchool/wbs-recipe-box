# Proposal

## Why

Signed-in users can browse every public recipe in the catalogue, but they have no way to keep the ones they like: to find a recipe again they have to scroll the catalogue or remember its link. A personal collection of saved recipes (FR012, FR016, FR018, FR020, FR022) turns the catalogue into something users come back to.

## What Changes

- New `saves` MongoDB collection: one document per `{ userId, recipeId }` pair, unique for each pair, with a creation timestamp.
- New collection API, all for signed-in users only:
  - `GET /api/collection` lists the user's saved recipes, newest save first, in the same response shape as the recipes API.
  - `POST /api/collection/:recipeId` saves a public recipe that is not the user's own. Saving it again changes nothing.
  - `DELETE /api/collection/:recipeId` removes a recipe from the user's collection, and changes nothing when it was not saved.
- Recipes that leave the catalogue leave collections: when the owner deletes a recipe or makes it private, every save of it is removed, so it disappears from other users' collections.
- Recipe page `/recipes/:id`: a signed-in user who is not the owner sees a Save button, or a Remove button when the recipe is already in their collection.
- New protected page `/collection` that lists the saved recipes, each with a Remove button, plus a "My collection" link in the navigation bar for signed-in users.

No existing endpoint, response shape or page changes behavior for anyone who does not use the collection.

## Capabilities

### New Capabilities
- `collection-api`: the saved-recipes data and the `/api/collection` endpoints, including the rules on which recipes can be saved and how saves are removed when a recipe is deleted or made private.
- `collection-ui`: the Save and Remove buttons on the recipe page and the protected `/collection` page with its navigation link.

### Modified Capabilities
<!-- None: the recipes API and recipe pages keep their current requirements; the collection adds to them without changing them. -->

## Impact

- **Backend**: new feature folder `backend/src/collection/` (`collection.model.ts`, `collection.schemas.ts`, `collection.controller.ts`, `collection.routes.ts`) mounted at `/api/collection` in `backend/src/app.ts`; `updateRecipe` and `deleteRecipe` in `backend/src/recipes/recipes.controller.ts` also remove the recipe's saves when it is deleted or made private.
- **Frontend**: new data functions in `frontend/src/data/`, a new `frontend/src/pages/Collection.tsx` page and route under `ProtectedLayout` in `App.tsx`, Save/Remove on `frontend/src/pages/RecipeDetail.tsx`, and a navigation link in `frontend/src/layouts/RootLayout.tsx`.
- **Docs**: the API table in `README.md` gains the three collection routes.
- **Data**: a new `saves` collection with a unique `{ userId, recipeId }` index. No migration of existing data; no new dependencies.
