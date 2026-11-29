import { finishGoogleSignIn, startGoogleSignIn } from "./auth";
import { getCurrentUser } from "./current-user";
import { chooseUsername } from "./onboarding";
import { handleRoomRequest } from "./rooms";
import { handleProfileImageRequest, uploadProfileImage } from "./profile-images";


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
        handle: async (_request, _env, user) =>
            Response.json({ userId: user.id, username: user.username }, { headers }),
    }],
    ["POST /api/onboarding/username", {
        access: "signed-in",
        handle: (request, env, user) => chooseUsername(request, env, user.id),
    }],
    ["PUT /api/me/profile-images/avatar", {
        access: "complete-profile",
        handle: (request, env, user) =>
            uploadProfileImage(request, env, user.id, "avatar"),
    }],
    ["PUT /api/me/profile-images/banner", {
        access: "complete-profile",
        handle: (request, env, user) =>
            uploadProfileImage(request, env, user.id, "banner"),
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

