import { equipAvatar } from "../db/user";

const headers = { "Cache-Control": "no-store" };

export async function selectAvatar(
    request: Request,
    env: Env,
    userId: string,
): Promise<Response> {
    if (request.headers.get("Origin") !== new URL(request.url).origin) {
        return Response.json({ error: "Invalid origin" }, { status: 403, headers });
    }

    const body: unknown = await request.json().catch(() => null);
    const avatarId =
        typeof body === "object" && body !== null && "avatarId" in body
            ? body.avatarId
            : undefined;

    if (typeof avatarId !== "string" || avatarId.trim() === "") {
        return Response.json({ error: "Choose an avatar" }, { status: 400, headers });
    }

    const equipped = await equipAvatar(env.laneforge_db, userId, avatarId);

    if (!equipped) {
        return Response.json({ error: "Avatar not unlocked" }, { status: 403, headers });
    }

    return Response.json({ avatarId }, { headers });
}

