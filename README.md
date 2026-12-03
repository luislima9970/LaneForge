## Sprint 1 Online lobby

**Goal:** Two players can join the same room and see each other connect
or disconnect in real time.

**Demo:** Create a room, copy the invite link, and open it in a second
browser. Both browsers show two players connected. In the Sprint 1
version, closing the second browser returns the host to “Waiting for
player” without refreshing.

## Sprint 2 Player profiles and automatic match start

**Goal:** Signed-in players can equip unlocked avatars, see each other’s
usernames and avatars in the lobby, and enter the same match automatically
after a five-second countdown. Each player can belong to one room at a time
and has 30 seconds to reconnect after losing their connection.

**Demo:** Equip an unlocked avatar, create a room, and share the invite
with a second player. Check that both players see the countdown and reach
the match screen at the same room URL. Disconnect one player and reopen
the room within 30 seconds to verify that they return to the same seat.
In a separate run, have the guest leave during the countdown and verify
that the host can use the same invite to bring in another player.

## Sprint 3 App design and database foundations

**Goal:** Design the main screens and finish the first database schema
for cards, cosmetic items, shop listings, purchases, player inventory,
notifications, and gameplay settings. Players can see which items they
own, and newly acquired cosmetics show an exclamation mark until seen.

**Demo:** Apply the migrations to a fresh local database and load starter
cards, cosmetics, and shop listings. Grant a test player a new avatar and
verify that it appears in their inventory with an exclamation mark.
Open the inventory and mark the avatar as seen, then refresh to confirm
the indicator stays cleared. Demonstrate a test shop purchase and save
a gameplay setting, such as reduced motion. Show how the player moves
between the lobby, collection, shop, and settings screens.

