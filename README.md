# LaneForge

LaneForge is an original multiplayer card game in development. The game is designed around a forge where players earn fragments during a match and spend them to modify their cards.

The current build includes real-time lobbies, player profiles, and a drag-and-drop deck builder. Playable matches and in-match forging are in development.

## What you can try today

- **Create a two-player lobby.** Share an invite link and see the other player join or leave in real time.
- **Set up a player profile.** Sign in with Google, choose a username, and equip an unlocked avatar. Both players can see each other’s profiles in the lobby.
- **Try the match countdown and reconnection.** When both players are ready, a five-second countdown takes them to the match screen. A disconnected player has 30 seconds to reclaim their seat.
- **Build a deck.** Drag cards from your collection into deck slots.

### Two-player demo

1. Sign in, create a room, and copy the invite link.
2. Open the link in a second browser profile and sign in with a different Google account.
3. Watch the lobby update in both windows and follow the countdown to the match screen.
4. Close the guest tab, then reopen the room within 30 seconds to try reconnecting.

## How it works

The React frontend calls a TypeScript API running on Cloudflare Workers. A Durable Object coordinates each room, tracks player connections, and sends lobby updates over WebSockets. The room also manages the countdown and reserves a disconnected player’s seat during the reconnection window.

| Technology | Role |
| --- | --- |
| React, TypeScript, Vite | Frontend, lobby UI, and deck builder |
| Cloudflare Workers | API routes, authentication, and requests to room Durable Objects |
| Durable Objects and WebSockets | Room state, live updates, countdowns, and reconnection |
| Cloudflare D1 | Persistent data such as users, cards, and decks |
| Cloudflare R2 | Profile image storage |

## Run locally

You’ll need Node.js, npm, and a Google OAuth web client to try the signed-in flow.

From the repository root, install the Worker and frontend dependencies:

```bash
npm ci
npm ci --prefix laneforge-web
```

Register `http://localhost:5173/api/auth/google/callback` as an authorised redirect URI in your Google OAuth client. Then create `.dev.vars` in the repository root:

```dotenv
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5173/api/auth/google/callback
```

Apply the D1 migrations locally and start the Vite development server:

```bash
npx wrangler d1 migrations apply laneforge-db --local
npm run dev --prefix laneforge-web -- --port 5173 --strictPort
```

Open [http://localhost:5173](http://localhost:5173). The Vite Cloudflare plugin runs the Worker alongside the frontend and uses the same local state directory as Wrangler.

## Repository layout

| Path | Contents |
| --- | --- |
| `laneforge-web/` | React frontend |
| `src/routes/` | Worker routes for authentication, profiles, rooms, and assets |
| `src/durable-objects/` | Room state and WebSocket lifecycle |
| `src/match/` | Match state and lifecycle logic |
| `src/db/` | D1 queries and persistence |
| `migrations/` | D1 schema and starter data |

## Roadmap

- Playable matches and card upgrades through the forge.
- Cosmetic inventory, shop listings, and test purchases.
- New-item indicators and gameplay settings such as reduced motion.
