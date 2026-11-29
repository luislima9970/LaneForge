import { getCurrentUser } from "./current-user";
import { getPageRedirect } from "./page-access";

export async function handlePageRequest(
    request: Request,
    env: Env,
    url: URL,
): Promise<Response> {
    if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method not allowed", {
            status: 405,
            headers: { Allow: "GET, HEAD" },
        });
    }

    const isPageNavigation =
        request.headers.get("Sec-Fetch-Mode") === "navigate" ||
        request.headers.get("Accept")?.includes("text/html") === true;

    if (!isPageNavigation) {
        return env.ASSETS.fetch(request);
    }

    const user = await getCurrentUser(request, env);
    const redirectTo = getPageRedirect(url.pathname, user);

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
}

