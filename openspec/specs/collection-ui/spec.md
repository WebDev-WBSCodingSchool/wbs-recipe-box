# collection-ui Specification

## Purpose

Gives signed-in users a way in the web app to save other users' public recipes from the recipe page and to find and remove them again on their own collection page.

## Requirements

### Requirement: Save or Remove on the recipe page
On `/recipes/:id`, a signed-in user who is not the recipe's owner SHALL see a Save button when the recipe is not in their collection and a Remove button when it is. Clicking Save SHALL add the recipe and then show Remove; clicking Remove SHALL remove it without asking for confirmation and then show Save. The button SHALL be disabled while its request runs. Signed-out visitors and the owner SHALL see neither button.

#### Scenario: Save a recipe
- **WHEN** user B opens A's public recipe, which is not in B's collection, and clicks Save
- **THEN** the button changes to Remove, and the recipe is listed on B's `/collection`

#### Scenario: Remove from the recipe page
- **WHEN** user B opens a recipe in B's collection, sees Remove and clicks it
- **THEN** the button changes to Save, and the recipe is no longer listed on B's `/collection`

#### Scenario: State survives a reload
- **WHEN** user B saves a recipe and reloads `/recipes/:id`
- **THEN** the page shows Remove

#### Scenario: Owner sees no Save
- **WHEN** user A opens their own recipe, public or private
- **THEN** neither Save nor Remove is shown, and Edit and Delete are shown as before

#### Scenario: Signed out sees no Save
- **WHEN** a signed-out visitor opens a public recipe
- **THEN** neither Save nor Remove is shown

#### Scenario: Save fails
- **WHEN** clicking Save or Remove fails, for example because the API cannot be reached or the recipe was made private meanwhile
- **THEN** the page stays, the button keeps its previous label, and the page shows the message from the recipes Error feedback requirement, such as "Could not reach the server. Check your connection and try again." or "Recipe not found"

### Requirement: My Collection page
The page `/collection` SHALL be available only to signed-in users; signed-out visitors SHALL be sent to `/login`. It SHALL list the user's saved recipes, most recently saved first, each with its title linking to `/recipes/:id`, its owner's name and a Remove button. Signed-in users SHALL see a "My collection" link to `/collection` in the navigation bar.

#### Scenario: Saved recipes listed
- **WHEN** user B, who has saved two of A's public recipes, opens `/collection`
- **THEN** both recipes are listed with their titles and A's name, the one saved last first

#### Scenario: Title opens the recipe
- **WHEN** user B clicks the title of a saved recipe on `/collection`
- **THEN** the browser is on `/recipes/<id of that recipe>` and shows Remove

#### Scenario: Navigation link
- **WHEN** a signed-in user looks at the navigation bar
- **THEN** it shows a "My collection" link to `/collection`; signed out, it does not

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens `/collection`
- **THEN** the browser is sent to `/login`

### Requirement: Remove on the collection page
Each recipe on `/collection` SHALL have a Remove button that removes it from the collection without asking for confirmation and then takes it off the list without reloading the page. While its request runs the button SHALL be disabled. If the remove fails, the recipe SHALL stay listed and the page SHALL show the message from the recipes Error feedback requirement.

#### Scenario: Remove from the list
- **WHEN** user B clicks Remove on a recipe on `/collection`
- **THEN** that recipe disappears from the list, the others stay, and it is still gone after a reload

#### Scenario: Remove fails
- **WHEN** user B clicks Remove and the API cannot be reached
- **THEN** the recipe stays listed and the page shows "Could not reach the server. Check your connection and try again."

### Requirement: My Collection states
While the collection loads, `/collection` SHALL show a loading indicator. With no saved recipes it SHALL show an empty-state message with a link to the catalogue at `/`. When loading fails it SHALL show the message from the recipes Error feedback requirement.

#### Scenario: Empty collection
- **WHEN** a signed-in user who has saved nothing opens `/collection`
- **THEN** the page says there are no saved recipes yet and links to `/`

#### Scenario: Recipe left the catalogue
- **WHEN** user B has saved A's public recipe and A deletes it or makes it private, then B opens `/collection`
- **THEN** the recipe is not listed

#### Scenario: Server unreachable
- **WHEN** a signed-in user opens `/collection` and the API cannot be reached
- **THEN** the page shows "Could not reach the server. Check your connection and try again." and no list
