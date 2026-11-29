import { setInitialUsername } from "../db/user";

export async function chooseUsername(
    request: Request,
    env: Env,
    userId: string,
): Promise<Response> {
    const headers = { "Cache-Control": "no-store" };

    if (request.headers.get("Origin") !== new URL(request.url).origin) {
        return Response.json(
            { error: "Invalid origin" },
            { status: 403, headers },
        );
    }

    const form = await request.formData().catch(() => null);
    const value = form?.get("username");
    const username = typeof value === "string" ? value.trim() : "";

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
        return Response.json(
            { error: "Use 3–20 letters, numbers, or underscores." },
            { status: 400, headers },
        );
    }

    const saved = await setInitialUsername(env.laneforge_db, userId, username);

    if (!saved) {
        return Response.json(
            { error: "That username is taken or you already chose one." },
            { status: 409, headers },
        );
    }

    return Response.json({ username }, { headers });
}

