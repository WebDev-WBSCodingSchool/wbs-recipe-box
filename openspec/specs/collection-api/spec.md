# collection-api Specification

## Purpose

Lets signed-in users keep a personal collection of other users' public recipes through the API: save a recipe once, list what they saved and remove it, with rules that keep private and deleted recipes out of every collection.

## Requirements

### Requirement: Saved recipes
Each user SHALL have a collection of saved recipes, stored as one save per pair of user and recipe. A pair SHALL be stored at most once, so a user can never hold the same recipe twice in their collection. The user of a save SHALL always be the signed-in user; it SHALL never be read from the request body.

#### Scenario: One save per pair
- **WHEN** user B saves A's public recipe twice, including two requests sent at the same time
- **THEN** B's collection contains that recipe exactly once

#### Scenario: Collections are per user
- **WHEN** users B and C each save A's public recipe
- **THEN** the recipe is in B's collection and in C's collection, and removing it from B's leaves it in C's

### Requirement: Collection authentication and validation
Every `/api/collection` endpoint SHALL require a signed-in user and SHALL answer a signed-out request with `401`. The `:recipeId` path parameter SHALL be validated as a well-formed recipe id and a malformed one SHALL be answered with `400`. Authentication SHALL be checked before validation. Every error SHALL be answered as `{ "message": "<text>" }`.

#### Scenario: Signed out
- **WHEN** a signed-out visitor sends `GET /api/collection`, `POST /api/collection/:recipeId` or `DELETE /api/collection/:recipeId`
- **THEN** the response is `401` with `{ "message": "..." }` and no collection changes

#### Scenario: Malformed id
- **WHEN** a signed-in user sends `POST` or `DELETE` to `/api/collection/not-an-id`
- **THEN** the response is `400` with `{ "message": "..." }`

#### Scenario: Signed out with a malformed id
- **WHEN** a signed-out visitor sends `POST /api/collection/not-an-id`
- **THEN** the response is `401`, not `400`

### Requirement: List the collection
`GET /api/collection` SHALL answer `200` with an array of the signed-in user's saved recipes, most recently saved first. Each recipe SHALL have the same shape as in the recipes API: `id` and no `_id` or `__v`, `owner` as `{ id, name }`, and no email anywhere in the body. It SHALL only contain recipes that are public, and SHALL be `[]` when nothing is saved.

#### Scenario: Saved recipes listed
- **WHEN** user B has saved two of A's public recipes and requests `GET /api/collection`
- **THEN** the response is `200` with both recipes, the one saved last first

#### Scenario: Only the user's own collection
- **WHEN** user B requests `GET /api/collection` while user C has saved recipes B has not
- **THEN** none of C's saved recipes that B has not saved are in the array

#### Scenario: Response shape
- **WHEN** `GET /api/collection` returns recipes
- **THEN** every recipe has `id`, `title`, `description`, `ingredients`, `steps`, `isPublic`, `owner`, `createdAt` and `updatedAt`, has no `_id` or `__v`, its `owner` is `{ "id": "<user id>", "name": "<user name>" }`, and the body contains no `email`

#### Scenario: Empty collection
- **WHEN** a signed-in user who has saved nothing requests `GET /api/collection`
- **THEN** the response is `200` with `[]`

### Requirement: Save a recipe
`POST /api/collection/:recipeId` SHALL add a public recipe owned by another user to the signed-in user's collection and answer `201` with the recipe. When the recipe is already saved it SHALL change nothing and answer `200` with the recipe. A recipe that does not exist or is another user's private recipe SHALL be answered with `404`. The user's own recipe, public or private, SHALL be answered with `403` and not saved.

#### Scenario: First save
- **WHEN** user B sends `POST /api/collection/<id of A's public recipe>`
- **THEN** the response is `201` with the recipe, and a later `GET /api/collection` by B contains it

#### Scenario: Save again
- **WHEN** user B sends `POST /api/collection/<id>` for a recipe already in B's collection
- **THEN** the response is `200` with the recipe and B's collection still contains it once, in the same position

#### Scenario: Own recipe
- **WHEN** user A sends `POST /api/collection/<id of A's own recipe>`, public or private
- **THEN** the response is `403` and A's collection is unchanged

#### Scenario: Another user's private recipe
- **WHEN** user B sends `POST /api/collection/<id of A's private recipe>`
- **THEN** the response is `404` and B's collection is unchanged

#### Scenario: Recipe does not exist
- **WHEN** a signed-in user sends `POST /api/collection/<well-formed id that matches no recipe>`
- **THEN** the response is `404`

### Requirement: Remove a recipe from the collection
`DELETE /api/collection/:recipeId` SHALL remove the recipe from the signed-in user's collection and answer `204` with no body. When the recipe is not in the collection, including when it no longer exists, it SHALL change nothing and still answer `204`. It SHALL never change the recipe itself or another user's collection.

#### Scenario: Remove a saved recipe
- **WHEN** user B sends `DELETE /api/collection/<id>` for a recipe in B's collection
- **THEN** the response is `204` and a later `GET /api/collection` by B does not contain it, while the recipe is still in the catalogue

#### Scenario: Remove a recipe that is not saved
- **WHEN** user B sends `DELETE /api/collection/<id>` for a recipe that is not in B's collection
- **THEN** the response is `204` and nothing changes

### Requirement: Recipes leaving the catalogue leave every collection
When the owner deletes a recipe, or updates it with `isPublic: false`, the recipe SHALL be removed from every user's collection. Making the recipe public again SHALL NOT restore it to any collection; users have to save it again.

#### Scenario: Recipe deleted
- **WHEN** user B has saved A's public recipe and A deletes the recipe
- **THEN** a later `GET /api/collection` by B does not contain it

#### Scenario: Recipe made private
- **WHEN** user B has saved A's public recipe and A updates it with `isPublic: false`
- **THEN** a later `GET /api/collection` by B does not contain it

#### Scenario: Recipe made public again
- **WHEN** A makes that recipe public again after it was made private
- **THEN** it is not in B's collection until B saves it again

#### Scenario: Other edits keep saves
- **WHEN** user B has saved A's public recipe and A updates its title and keeps `isPublic: true`
- **THEN** B's collection still contains the recipe, with the new title
