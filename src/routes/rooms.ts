import { getSessionUserId } from "./auth";

export async function handleRoomRequest(
    request: Request,
    env: Env,
): Promise<Response | undefined> {
    const { pathname } = new URL(request.url);

    const isCreateRoom = request.method === "POST" && pathname === "/api/rooms";
    const socketRoomId = request.method === "GET"
        ? /^\/api\/rooms\/([^/]+)\/socket$/.exec(pathname)?.[1]
        : undefined;

    if (!isCreateRoom && !socketRoomId) {
        return undefined;
    }

    const userId = await getSessionUserId(request, env);

    if (!userId) {
        return Response.json({ error: "Sign in required" }, { status: 401 });
    }

    if (socketRoomId) {
        const room = env.MY_DURABLE_OBJECT.getByName(socketRoomId);
        const forwardedRequest = new Request(request);

        forwardedRequest.headers.set("X-LaneForge-User-Id", userId);
        return room.fetch(forwardedRequest);
    }

    return createRoom(env, userId);
}

async function createRoom(env: Env, userId: string): Promise<Response> {
    const roomId = crypto.randomUUID();
    const room = env.MY_DURABLE_OBJECT.getByName(roomId);

    await room.initialize(userId);

    return Response.json(
        { message: `Created Room ${roomId} successfully!`, id: roomId },
        { status: 201 },
    );
}

