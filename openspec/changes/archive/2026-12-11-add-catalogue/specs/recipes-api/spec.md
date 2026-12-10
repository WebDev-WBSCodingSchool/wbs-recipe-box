# Spec Delta

## ADDED Requirements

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
