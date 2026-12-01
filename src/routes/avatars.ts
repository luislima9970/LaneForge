import { equipAvatar } from "../db/user";
import { rejectCrossOriginRequest } from "./csrf";

const headers = { "Cache-Control": "no-store" };

export async function selectAvatar(
    request: Request,
    env: Env,
    userId: string,
): Promise<Response> {
    const crossOriginResponse = rejectCrossOriginRequest(request);
    if (crossOriginResponse) return crossOriginResponse;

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

