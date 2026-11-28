

export async function handleRoomRequest(
    request: Request,
    env: Env,
): Promise<Response | undefined> {
    const { pathname } = new URL(request.url);

    const socketRoute = /^\/api\/rooms\/([^/]+)\/socket$/.exec(pathname);

    if (request.method === "GET" && socketRoute) {
        
        const roomId = socketRoute[1];
        const room = env.MY_DURABLE_OBJECT.getByName(roomId);

        return room.fetch(request);
    }

    if (request.method === "POST" && pathname === "/api/rooms") {

        return create_room(env);

    }

    return undefined;
}


async function create_room(env: Env): Promise<Response | undefined> {

    const roomId = crypto.randomUUID(); // for tests only doesnt avoid collisons 
    const room = env.MY_DURABLE_OBJECT.getByName(roomId);
    await room.initialize();

    return Response.json({ message: "Created Room " + roomId + " successfully!", id: roomId }, { status: 201 });
}

