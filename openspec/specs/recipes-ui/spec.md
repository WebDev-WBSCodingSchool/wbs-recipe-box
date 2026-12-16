# recipes-ui Specification

## Purpose

Gives anyone, signed in or not, a home page that browses the catalogue of public recipes, and gives signed-in users pages in the web app to view a recipe, list their own recipes, and create, edit and delete them, with the same validation as the API and clear feedback when something goes wrong.

## Requirements

### Requirement: Recipe page
The page `/recipes/:id` SHALL be reachable signed in or signed out and SHALL show the recipe's title, description, owner name, ingredients (quantity, unit and name for each, in order) and numbered steps in order. It SHALL show whether the recipe is public or private to its owner. While the recipe loads it SHALL show a loading indicator.

#### Scenario: Visitor views a public recipe
- **WHEN** a signed-out visitor opens `/recipes/<id of a public recipe>`
- **THEN** the page shows the title, description, owner name, every ingredient and every step in order, and no Edit or Delete button

#### Scenario: Owner views their private recipe
- **WHEN** the owner opens `/recipes/<id of their private recipe>`
- **THEN** the page shows the recipe with a private badge

#### Scenario: Recipe not found or private
- **WHEN** anyone other than the owner opens `/recipes/<id of a private recipe>`, or anyone opens an id that does not exist or is malformed
- **THEN** the page shows a "Recipe not found" message with a link back to `/`, and no recipe content

### Requirement: Owner actions on the recipe page
The recipe page SHALL show Edit and Delete buttons only when the signed-in user is the recipe's owner. Edit SHALL go to `/my-recipes/:id/edit`. Delete SHALL ask for confirmation, and after a successful delete SHALL go to `/my-recipes`. If the delete fails, the page SHALL stay and show the error message.

#### Scenario: Other user sees no actions
- **WHEN** a signed-in user opens another user's public recipe
- **THEN** no Edit or Delete button is shown

#### Scenario: Owner deletes
- **WHEN** the owner clicks Delete and confirms
- **THEN** the recipe is deleted and the browser is on `/my-recipes`, where the recipe is no longer listed

#### Scenario: Owner cancels delete
- **WHEN** the owner clicks Delete and cancels the confirmation
- **THEN** nothing is deleted and the page is unchanged

### Requirement: My Recipes list
The page `/my-recipes` SHALL be available only to signed-in users; signed-out visitors SHALL be sent to `/login`. It SHALL list every recipe the user owns, public and private, newest first, each with its title linking to `/recipes/:id` and a "Public" or "Private" badge. It SHALL offer a link to `/my-recipes/new`. With no recipes it SHALL show an empty-state message with that link. Signed-in users SHALL see a "My recipes" link in the navigation bar.

#### Scenario: List with badges
- **WHEN** a user with one public and one private recipe opens `/my-recipes`
- **THEN** both recipes are listed, one with a "Public" badge and one with a "Private" badge

#### Scenario: Only own recipes
- **WHEN** user A opens `/my-recipes` while user B owns recipes
- **THEN** none of B's recipes are listed

#### Scenario: Empty state
- **WHEN** a user who owns no recipes opens `/my-recipes`
- **THEN** the page says there are no recipes yet and links to `/my-recipes/new`

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens `/my-recipes`, `/my-recipes/new` or `/my-recipes/:id/edit`
- **THEN** the browser is sent to `/login`

### Requirement: Recipe form
The pages `/my-recipes/new` and `/my-recipes/:id/edit` SHALL show a form with a title input, a description textarea, one row per ingredient (name, quantity and optional unit), one row per step, buttons to add an ingredient row and a step row, a button on each row to remove it, and a public switch. A row SHALL NOT be removable when it is the only row of its list. On a successful save the browser SHALL go to `/recipes/:id` of the saved recipe.

#### Scenario: Create a recipe
- **WHEN** a signed-in user fills in a title, two ingredients and three steps, turns the public switch on and submits on `/my-recipes/new`
- **THEN** the recipe is created as public and the browser shows its recipe page with the ingredients and steps in the entered order

#### Scenario: Add and remove rows
- **WHEN** the user adds two step rows and removes the middle one
- **THEN** the form shows the remaining steps in their order, and only those are saved

#### Scenario: Last row cannot be removed
- **WHEN** the ingredient list has one row
- **THEN** that row's remove button is disabled

#### Scenario: Edit a recipe
- **WHEN** the owner opens `/my-recipes/:id/edit`, changes the title and submits
- **THEN** the recipe is updated and the browser shows its recipe page with the new title

#### Scenario: Edit someone else's recipe
- **WHEN** a signed-in user opens `/my-recipes/<id of another user's public recipe>/edit`
- **THEN** the page shows a message that they can only edit their own recipes and does not show the form

#### Scenario: Edit a recipe that is not found
- **WHEN** a signed-in user opens `/my-recipes/<id>/edit` for a recipe that does not exist or is another user's private recipe
- **THEN** the page shows a "Recipe not found" message and does not show the form

### Requirement: Form starting values
A new form SHALL start with one empty ingredient row, one empty step row and the public switch off. The edit form SHALL start filled with the recipe's current values.

#### Scenario: New form
- **WHEN** a signed-in user opens `/my-recipes/new`
- **THEN** the form shows one empty ingredient row, one empty step row and the public switch off

#### Scenario: Edit form filled
- **WHEN** the owner opens `/my-recipes/:id/edit`
- **THEN** the form shows the recipe's current title, description, ingredients, steps and public setting

### Requirement: Form validation
The form SHALL check the same rules as the API before sending: a non-empty title, at least one ingredient, every ingredient with a non-empty name and a quantity greater than zero, at least one step, and every step non-empty. When a rule fails, the form SHALL NOT send the request and SHALL show a message next to each invalid field. Fields SHALL keep their values after a failed check.

#### Scenario: Empty title
- **WHEN** the user submits with an empty title
- **THEN** no request is sent and a message under the title says it is required

#### Scenario: Invalid quantity
- **WHEN** the user submits with an ingredient quantity of `0` or left empty
- **THEN** no request is sent and a message on that ingredient row says the quantity must be greater than zero

#### Scenario: Empty step
- **WHEN** the user submits with an empty step row
- **THEN** no request is sent and a message on that step row says it cannot be empty

### Requirement: Error feedback
The recipe pages SHALL show a clear message for each kind of failure instead of failing silently: the server's message for a `400`; a "please sign in" message for a `401`; "You can only change your own recipes" for a `403`; "Recipe not found" for a `404`; and "Could not reach the server. Check your connection and try again." when the request does not reach the server. A failed save or delete SHALL leave the form values and the page as they were, so the user can retry.

#### Scenario: Server rejects the body
- **WHEN** a submitted form is answered with `400`
- **THEN** the form shows the server's message and keeps the entered values

#### Scenario: Network failure
- **WHEN** the API cannot be reached while loading, saving or deleting
- **THEN** the page shows "Could not reach the server. Check your connection and try again." and keeps any entered values

#### Scenario: Permission denied
- **WHEN** a save or delete is answered with `403`
- **THEN** the page shows "You can only change your own recipes"

#### Scenario: Session expired
- **WHEN** a save or delete is answered with `401`
- **THEN** the page shows a message asking the user to sign in again

### Requirement: Catalogue
The home page `/` SHALL be reachable signed in or signed out and SHALL show every public recipe, newest first, as one card per recipe. The page SHALL NOT show private recipes, including the signed-in user's own.

#### Scenario: Visitor browses the catalogue
- **WHEN** a signed-out visitor opens `/` while users A and B each own a public recipe
- **THEN** the page shows a card for each recipe with its title, description and owner's name, without asking the visitor to sign in

#### Scenario: Newest first
- **WHEN** anyone opens `/` and two public recipes exist
- **THEN** the card of the more recently created recipe comes first

#### Scenario: Private recipes hidden
- **WHEN** user A, who owns one public and one private recipe, opens `/`
- **THEN** a card is shown for A's public recipe and none for A's private recipe

### Requirement: Catalogue cards
Each card on `/` SHALL show the recipe's title, its description and its owner's name, and SHALL link to `/recipes/:id`. A card for a recipe with an empty description SHALL show no description text. A long description SHALL be shortened on the card to a few lines; the full text is on the recipe page.

#### Scenario: Card opens the recipe
- **WHEN** a visitor clicks a recipe card on `/`
- **THEN** the browser is on `/recipes/<id of that recipe>` and shows the full recipe

#### Scenario: Empty description
- **WHEN** a public recipe has an empty description
- **THEN** its card shows the title and owner's name and no description text

### Requirement: Catalogue states
While the recipes load, `/` SHALL show a loading indicator. With no public recipes it SHALL show an empty-state message. When loading fails it SHALL show the message from the Error feedback requirement, such as "Could not reach the server. Check your connection and try again." when the request does not reach the server.

#### Scenario: Empty catalogue
- **WHEN** anyone opens `/` and no public recipe exists
- **THEN** the page shows a message that there are no public recipes yet, and no cards

#### Scenario: Server unreachable
- **WHEN** anyone opens `/` and the API cannot be reached
- **THEN** the page shows "Could not reach the server. Check your connection and try again." and no cards
