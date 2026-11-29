import { findUserById } from "./db/user";
import { getSessionUserId, handleAuthRequest } from "./routes/auth";
import { getPageRedirect } from "./routes/page-access";
import { handleRoomRequest } from "./routes/rooms";

export { MyDurableObject } from "./durable-objects/room";

export default {
    async fetch(request, env): Promise<Response> {
        const { pathname } = new URL(request.url);

        const authResponse = await handleAuthRequest(request, env);
        if (authResponse !== undefined) {
            return authResponse;
        }

        const isApiRequest = pathname.startsWith("/api/");
        const isPageRequest =
            (request.method === "GET" || request.method === "HEAD") &&
            (request.headers.get("Sec-Fetch-Mode") === "navigate" ||
                request.headers.get("Accept")?.includes("text/html"));

        if (!isApiRequest && !isPageRequest) {
            return env.ASSETS.fetch(request);
        }

        const userId = await getSessionUserId(request, env);
        const user = userId === null
            ? null
            : await findUserById(env.laneforge_db, userId);

        if (isApiRequest) {
            if (user === null) {
                return Response.json({ error: "Sign in required" }, {
                    status: 401,
                    headers: { "Cache-Control": "no-store" },
                });
            }

            if (!user.isRegistrationComplete) {
                return Response.json({ error: "REGISTRATION_REQUIRED" }, {
                    status: 403,
                    headers: { "Cache-Control": "no-store" },
                });
            }

            const roomResponse = await handleRoomRequest(request, env);
            return roomResponse ?? new Response("Not found", { status: 404 });
        }

        const redirectTo = getPageRedirect(pathname, user);

        if (redirectTo !== null) {
            return new Response(null, {
                status: 302,
                headers: {
                    Location: redirectTo,
                    "Cache-Control": "no-store",
                },
            });
        }

        return env.ASSETS.fetch(request);
    },
} satisfies ExportedHandler<Env>;

