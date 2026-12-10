# Spec Delta

## ADDED Requirements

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
