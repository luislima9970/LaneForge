# LaneForge user stories

## Sprint 1 — Online lobby and reconnect

**Goal** — Two players can join the same lobby, see connection changes live,
and return to the same seat after a refresh or brief network interruption.

### 1. Create a lobby

As a host, I want to create a lobby so I have a room where a friend can join me.

- Clicking **Create Room** opens a lobby with a unique room ID.
- The host sees **Waiting for player**.

### 2. Invite a friend

As a host, I want to copy an invite link so my friend can open my lobby.

- Clicking **Copy Invite** copies the lobby URL.
- Opening the URL in another browser opens the same lobby.

### 3. Join a lobby

As a guest, I want to join my friend's lobby so we can play together.

- The host appears as **Player 1** and the guest takes the **Player 2** seat.
- Both browsers show **2 players connected** without refreshing.
- A third visitor sees **Room full** while both seats are taken.

### 4. See when a player disconnects

As a player, I want to see when my opponent goes offline so I know
whether to wait for them.

- When a player's connection closes, the other browser shows that player
  as **Disconnected** without refreshing.
- The disconnected player's seat stays reserved for a short reconnect window.
- When the window expires, another guest can use the same invite link
  to take the open seat.

### 5. Reconnect to the same seat

As a player, I want to return to my seat after refreshing or briefly
losing my connection so I can continue with the same opponent.

- Refreshing the page during the reconnect window restores the player's
  original seat and shows the current lobby status.
- After a brief network interruption, the browser reconnects automatically
  when the connection returns.
- The other browser sees the player come back online without refreshing.
- Opening the invite link in a fresh browser cannot reclaim a reserved seat.

### Sprint 1 demo

1. Create a lobby and open the invite link in a second browser.
2. Confirm that both browsers show **2 players connected**.
3. Refresh Player 2 and confirm they return to the same seat.
4. Briefly take Player 2 offline. Confirm that Player 1 sees the disconnect
   and that Player 2 reconnects automatically when the network returns.

