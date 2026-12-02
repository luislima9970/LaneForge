import { getSessionUserId } from "./auth";
import { rejectCrossOriginRequest } from "./csrf";

export async function handleRoomRequest(
    request: Request,
    env: Env,
): Promise<Response | undefined> {
    const { pathname } = new URL(request.url);

    const isCreateRoom = request.method === "POST" && pathname === "/api/rooms";

    const socketRoomId = request.method === "GET"
        ? /^\/api\/rooms\/([^/]+)\/socket$/.exec(pathname)?.[1]
        : undefined;

    const leaveRoomId = request.method === "POST"
        ? /^\/api\/rooms\/([^/]+)\/leave$/.exec(pathname)?.[1]
        : undefined;

    if (!isCreateRoom && !socketRoomId && !leaveRoomId) {
        return undefined;
    }

    const crossOriginResponse = rejectCrossOriginRequest(request);
    if (crossOriginResponse) return crossOriginResponse;

    const userId = await getSessionUserId(request, env);

    if (!userId) {
        return Response.json({ error: "Sign in required" }, { status: 401 });
    }

    if (socketRoomId) {
        return connectToRoom(request, env, socketRoomId, userId);
    }

    if (leaveRoomId) {
        return leaveRoom(env, leaveRoomId, userId);
    }

    return createRoom(env, userId);
}

async function createRoom(env: Env, userId: string): Promise<Response> {
    const roomId = crypto.randomUUID();
    const room = env.MY_DURABLE_OBJECT.getByName(roomId);
    const result = await room.initialize(roomId, userId);

    if (result === null) {
        return Response.json(
            { error: "Your room membership changed. Please try again." },
            { status: 409 },
        );
    }

    return Response.json(
        { id: result.roomId },
        { status: result.created ? 201 : 200 },
    );
}

function connectToRoom(
    request: Request,
    env: Env,
    roomId: string,
    userId: string,
): Promise<Response> {
    const room = env.MY_DURABLE_OBJECT.getByName(roomId);
    const forwardedRequest = new Request(request);

    forwardedRequest.headers.set("X-LaneForge-User-Id", userId);
    forwardedRequest.headers.set("X-LaneForge-Room-Id", roomId);

    return room.fetch(forwardedRequest);
}

async function leaveRoom(
    env: Env,
    roomId: string,
    userId: string,
): Promise<Response> {
    const room = env.MY_DURABLE_OBJECT.getByName(roomId);
    const result = await room.leave(userId);

    if (result === "not-found") {
        return Response.json(
            { error: "Room membership not found" },
            { status: 404 },
        );
    }

    return new Response(null, { status: 204 });
}

