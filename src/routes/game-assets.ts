export async function handleGameAssetRequest(
    request: Request,
    env: Env,
): Promise<Response | undefined> {
    const { pathname } = new URL(request.url);

    if (!pathname.startsWith("/effects/") && !pathname.startsWith("/avatars/")) {
        return undefined;
    }

    if (request.method !== "GET") {
        return new Response("Method not allowed", {
            status: 405,
            headers: { Allow: "GET" },
        });
    }

    const key = pathname.slice(1);
    const object = await env.PROFILE_IMAGES.get(key);

    if (!object) {
        return new Response("Asset not found", { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("ETag", object.httpEtag);
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(object.body, { headers });
}

