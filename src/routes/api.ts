import { listUnlockedAvatars } from "../db/user";
import { finishGoogleSignIn, startGoogleSignIn } from "./auth";
import { getCurrentUser } from "./current-user";
import { chooseUsername } from "./onboarding";
import { handleRoomRequest } from "./rooms";
import { selectAvatar } from "./avatars";
import { listOwnedCards } from "../db/card";
import { listUserDecks } from "../db/deck";
import { listForges } from "../db/forge";
import { createDeck, selectDeck } from "./decks";

type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

type ApiRoute =
    | {
        access: "public";
        handle: (request: Request, env: Env, url: URL) => Promise<Response>;
    }
    | {
        access: "signed-in" | "complete-profile";
        handle: (request: Request, env: Env, user: CurrentUser) => Promise<Response>;
    };

const headers = { "Cache-Control": "no-store" };

const routes: ReadonlyMap<string, ApiRoute> = new Map<string, ApiRoute>([
    ["GET /api/auth/google", {
        access: "public",
        handle: (_request, env, url) => startGoogleSignIn(url, env),
    }],
    ["GET /api/auth/google/callback", {
        access: "public",
        handle: (request, env, url) => finishGoogleSignIn(request, url, env),
    }],
    ["GET /api/me", {
        access: "signed-in",
        handle: async (_request, env, user) => {
            const unlockedAvatars = await listUnlockedAvatars(env.laneforge_db, user.id);
            const equippedAvatar =
                unlockedAvatars.find((avatar) => avatar.id === user.avatarKey) ?? null;

            return Response.json({
                userId: user.id,
                selectedDeckId: user.selectedDeckId,
                username: user.username,
                equippedAvatar,
                unlockedAvatars,

            }, { headers });
        },
    }],
    ["POST /api/onboarding/username", {
        access: "signed-in",
        handle: (request, env, user) => chooseUsername(request, env, user.id),
    }],
    ["PUT /api/me/avatar", {
        access: "complete-profile",
        handle: (request, env, user) => selectAvatar(request, env, user.id),
    }],
    ["GET /api/me/cards", {
        access: "complete-profile",
        handle: async (_request, env, user) => {
            const cards = await listOwnedCards(env.laneforge_db, user.id);
            return Response.json({ cards }, { headers });
        },
    }],
    ["GET /api/forges", {
        access: "complete-profile",
        handle: async (_request, env) => {
            const forges = await listForges(env.laneforge_db);
            return Response.json({ forges }, { headers });
        },
    }],
    ["GET /api/me/decks", {
        access: "complete-profile",
        handle: async (_request, env, user) => {
            const decks = await listUserDecks(env.laneforge_db, user.id);
            return Response.json({ decks }, { headers });
        },
    }],
    ["POST /api/me/deck", {
        access: "complete-profile",
        handle: (request, env, user) => createDeck(request, env, user.id),
    }],
    ["PATCH /api/me/selected-deck", {
        access: "complete-profile",
        handle: (request, env, user) => selectDeck(request, env, user.id),
    }],
]);

export async function handleApiRequest(
    request: Request,
    env: Env,
    url: URL,
): Promise<Response> {
    const route = routes.get(`${request.method} ${url.pathname}`);

    if (route?.access === "public") {
        return route.handle(request, env, url);
    }

    const user = await getCurrentUser(request, env);

    if (user === null) {
        return Response.json({ error: "Sign in required" }, { status: 401, headers });
    }

    const requiresCompleteProfile = route === undefined || route.access === "complete-profile";

    if (requiresCompleteProfile && !user.isRegistrationComplete) {
        return Response.json({ error: "REGISTRATION_REQUIRED" }, { status: 403, headers });
    }

    if (route !== undefined) {
        return route.handle(request, env, user);
    }

    const roomResponse = await handleRoomRequest(request, env);
    return roomResponse ?? Response.json({ error: "Not found" }, { status: 404, headers });
}

