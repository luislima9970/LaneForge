export function isSameOriginRequest(request: Request): boolean {
    const origin = request.headers.get("Origin");
    return origin !== null && origin === new URL(request.url).origin;
}

export function rejectCrossOriginRequest(request: Request): Response | null {
    if (isSameOriginRequest(request)) {
        return null;
    }

    return Response.json(
        { error: "Invalid origin" },
        {
            status: 403,
            headers: { "Cache-Control": "no-store" },
        },
    );
}
