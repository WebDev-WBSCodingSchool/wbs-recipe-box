# recipes-api Specification

## Purpose

Lets signed-in users store their own recipes through the API, public or private, and read, update and delete them, and lets anyone, signed in or not, browse the catalogue of public recipes, with ownership, visibility and validation rules that protect other users' recipes and personal data.

## Requirements

### Requirement: Recipe data
A recipe SHALL have a `title` (non-empty string after trimming), a `description` (string, empty when not given), `isPublic` (boolean, `false` when not given), an `owner` and `createdAt` and `updatedAt` timestamps.

#### Scenario: Defaults applied on create
- **WHEN** a signed-in user creates a recipe with a title, one ingredient and one step, and no `description` or `isPublic`
- **THEN** the stored recipe has `description` equal to `""` and `isPublic` equal to `false`

### Requirement: Ingredients and steps
A recipe SHALL have `ingredients`, an array of at least one `{ name, quantity, unit }` where `name` is a non-empty string, `quantity` is a number greater than zero and `unit` is an optional string such as `g` or `tbsp`, and `steps`, an ordered array of at least one non-empty string. Steps and ingredients SHALL be returned in the order they were sent.

#### Scenario: Order preserved
- **WHEN** a recipe is created with steps `["Boil water", "Add pasta", "Drain"]`
- **THEN** every response for that recipe lists the steps in that same order

### Requirement: Recipe owner
The owner SHALL always be the signed-in user who created the recipe; an `owner` sent in a request body SHALL be ignored.

#### Scenario: Owner taken from the session
- **WHEN** a signed-in user creates a recipe whose body includes `"owner": "<another user's id>"`
- **THEN** the created recipe's owner is the signed-in user

### Requirement: Response shape
Every recipe in a response SHALL use `id` instead of `_id`, SHALL NOT include a `__v` field, and SHALL present its owner as an object with exactly `id` and `name`. No recipe response SHALL contain any user's email address.

#### Scenario: Recipe response fields
- **WHEN** any recipe endpoint returns a recipe
- **THEN** the recipe has `id`, `title`, `description`, `ingredients`, `steps`, `isPublic`, `owner`, `createdAt` and `updatedAt`, and has no `_id` or `__v`

#### Scenario: Owner without email
- **WHEN** any recipe endpoint returns a recipe
- **THEN** `owner` is `{ "id": "<user id>", "name": "<user name>" }` and the response body contains no `email`

### Requirement: Error responses
Every error from the recipes API SHALL be answered as JSON of the form `{ "message": "<text>" }` with the status code described in these requirements.

#### Scenario: Error body
- **WHEN** a recipes request fails with `400`, `401`, `403` or `404`
- **THEN** the body is `{ "message": "..." }` with a non-empty, human-readable message

### Requirement: Validation
The API SHALL validate request bodies for create and update against the rules in Recipe data and Ingredients and steps, and SHALL validate the `:id` path parameter as a well-formed recipe id. Invalid input SHALL be answered with `400` and a message that names the invalid fields. Authentication SHALL be checked before validation, so a signed-out request is answered with `401` even when its body or id is invalid.

#### Scenario: Missing title
- **WHEN** a signed-in user sends `POST /api/recipes` with an empty or whitespace-only `title`
- **THEN** the response is `400` and the message mentions `title`

#### Scenario: No ingredients or no steps
- **WHEN** a signed-in user sends `POST /api/recipes` with `ingredients: []` or `steps: []`
- **THEN** the response is `400` and the message mentions the empty field

#### Scenario: Non-positive quantity
- **WHEN** a signed-in user sends an ingredient with `quantity` of `0`, a negative number or a non-number
- **THEN** the response is `400` and the message mentions `quantity`

#### Scenario: Malformed id
- **WHEN** anyone requests `GET /api/recipes/not-an-id`, or a signed-in user sends `PUT` or `DELETE` to it
- **THEN** the response is `400`

#### Scenario: Signed out with an invalid body
- **WHEN** a signed-out visitor sends `POST /api/recipes` with an invalid body
- **THEN** the response is `401`, not `400`

### Requirement: Create a recipe
`POST /api/recipes` SHALL require a signed-in user, create a recipe owned by that user from a valid body, and answer `201` with the created recipe.

#### Scenario: Successful create
- **WHEN** a signed-in user sends a valid recipe to `POST /api/recipes`
- **THEN** the response is `201` with the created recipe, including its `id` and the user as `owner`

#### Scenario: Signed out
- **WHEN** a signed-out visitor sends `POST /api/recipes`
- **THEN** the response is `401` and no recipe is created

### Requirement: List my recipes
`GET /api/recipes/mine` SHALL require a signed-in user and answer `200` with an array of every recipe that user owns, public and private, newest first. It SHALL NOT include other users' recipes.

#### Scenario: Own recipes only
- **WHEN** user A, who owns one public and one private recipe, requests `GET /api/recipes/mine` while user B also owns recipes
- **THEN** the response is `200` with exactly A's two recipes

#### Scenario: No recipes yet
- **WHEN** a signed-in user who owns no recipes requests `GET /api/recipes/mine`
- **THEN** the response is `200` with `[]`

#### Scenario: Signed out
- **WHEN** a signed-out visitor requests `GET /api/recipes/mine`
- **THEN** the response is `401`

### Requirement: Read a recipe
`GET /api/recipes/:id` SHALL answer `200` with the recipe when it is public, to anyone including signed-out visitors, and when it is private and the requester is its owner. A private recipe requested by anyone else, signed in or not, SHALL be answered with `404`, exactly as a recipe that does not exist.

#### Scenario: Public recipe, signed out
- **WHEN** a signed-out visitor requests a public recipe
- **THEN** the response is `200` with the recipe

#### Scenario: Private recipe, owner
- **WHEN** the owner requests their private recipe
- **THEN** the response is `200` with the recipe

#### Scenario: Private recipe, another user
- **WHEN** a signed-in user who is not the owner requests a private recipe
- **THEN** the response is `404`

#### Scenario: Private recipe, signed out
- **WHEN** a signed-out visitor requests a private recipe
- **THEN** the response is `404`

#### Scenario: Recipe does not exist
- **WHEN** anyone requests a well-formed id that matches no recipe
- **THEN** the response is `404`

### Requirement: Update a recipe
`PUT /api/recipes/:id` SHALL require a signed-in user, SHALL replace the recipe's `title`, `description`, `ingredients`, `steps` and `isPublic` with a valid body, and SHALL answer `200` with the updated recipe. Only the owner SHALL be allowed to update: a signed-out visitor SHALL get `401`, any other signed-in user SHALL get `403` whether the recipe is public or private, and a recipe that does not exist SHALL get `404`. The owner and `createdAt` SHALL NOT change.

#### Scenario: Owner updates
- **WHEN** the owner sends a valid body to `PUT /api/recipes/:id`
- **THEN** the response is `200` with the new values and a later `updatedAt`

#### Scenario: Owner makes a recipe private
- **WHEN** the owner updates a public recipe with `isPublic: false`
- **THEN** other users requesting `GET /api/recipes/:id` get `404`

#### Scenario: Another user
- **WHEN** a signed-in user who is not the owner sends `PUT /api/recipes/:id`
- **THEN** the response is `403` and the recipe is unchanged

#### Scenario: Signed out
- **WHEN** a signed-out visitor sends `PUT /api/recipes/:id`
- **THEN** the response is `401` and the recipe is unchanged

#### Scenario: Recipe does not exist
- **WHEN** a signed-in user sends a valid body to `PUT` for a well-formed id that matches no recipe
- **THEN** the response is `404`

### Requirement: Delete a recipe
`DELETE /api/recipes/:id` SHALL require a signed-in user and SHALL delete the recipe only when that user is its owner, answering `204` with no body. A signed-out visitor SHALL get `401`, any other signed-in user SHALL get `403`, and a recipe that does not exist SHALL get `404`.

#### Scenario: Owner deletes
- **WHEN** the owner sends `DELETE /api/recipes/:id`
- **THEN** the response is `204` and a later `GET /api/recipes/:id` by the owner is `404`

#### Scenario: Another user
- **WHEN** a signed-in user who is not the owner sends `DELETE /api/recipes/:id`
- **THEN** the response is `403` and the recipe still exists

#### Scenario: Signed out
- **WHEN** a signed-out visitor sends `DELETE /api/recipes/:id`
- **THEN** the response is `401` and the recipe still exists

### Requirement: Public catalogue
`GET /api/recipes` SHALL be callable by anyone, signed in or signed out, and SHALL answer `200` with an array of every public recipe from every user, newest first by `createdAt`. It SHALL NOT include any private recipe, including the requester's own private recipes. Each recipe in the array SHALL follow the Response shape requirement, so its owner is `{ id, name }` and no email appears in the body. When there are no public recipes the response SHALL be `200` with `[]`.

#### Scenario: Signed-out visitor reads the catalogue
- **WHEN** a signed-out visitor requests `GET /api/recipes` while user A owns a public recipe
- **THEN** the response is `200` and the array contains A's public recipe

#### Scenario: Public recipes from every user
- **WHEN** user A and user B each own one public recipe and anyone requests `GET /api/recipes`
- **THEN** the array contains both recipes

#### Scenario: Private recipes excluded
- **WHEN** user A owns one public and one private recipe and A, B or a signed-out visitor requests `GET /api/recipes`
- **THEN** the array contains A's public recipe and does not contain A's private recipe

#### Scenario: Newest first
- **WHEN** a public recipe is created after another public recipe and anyone requests `GET /api/recipes`
- **THEN** the newer recipe comes before the older one in the array

#### Scenario: Recipe made private leaves the catalogue
- **WHEN** the owner updates a public recipe with `isPublic: false`
- **THEN** a later `GET /api/recipes` does not contain that recipe

#### Scenario: Catalogue response shape
- **WHEN** `GET /api/recipes` returns recipes
- **THEN** every recipe has `id` and no `_id` or `__v`, its `owner` is `{ "id": "<user id>", "name": "<user name>" }`, and the body contains no `email`

#### Scenario: No public recipes
- **WHEN** no public recipe exists and anyone requests `GET /api/recipes`
- **THEN** the response is `200` with `[]`
