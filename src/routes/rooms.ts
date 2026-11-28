

export async function handleRoomRequest(
    request: Request,
    env: Env,
): Promise<Response | undefined> {
    const { pathname } = new URL(request.url);

    if (request.method === "POST" && pathname === "/api/rooms") {

        const roomId = crypto.randomUUID(); // for tests only doesnt avoid collisons 
        const room = env.MY_DURABLE_OBJECT.getByName(roomId);
        await room.initialize();

        return Response.json({ message: "Created Room " + roomId + " successfully!", id: roomId  });
    }

    return undefined;
}