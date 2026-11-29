## Sprint 1 Online lobby

**Goal:** Two players can join the same room and see each other connect
or disconnect in real time.

**Demo:** Create a room, copy the invite link, and open it in a second
browser. Both browsers show two players connected. Close the second
browser and verify that the first shows “Waiting for player” without
refreshing.

## Sprint 2 Player profiles and automatic match start

**Goal:** Two players can customize their profiles, see each other’s usernames, avatars, and banners in the lobby, and enter the same match automatically when both connect.

**Demo:** Upload an avatar and banner, create a room, and open the invite link in a second browser. The host sees “Waiting for player” until the guest connects. The guest’s profile card animates in, and both browsers open the same `/matches/<id>` page. Refresh one browser and verify that it returns to the same match.