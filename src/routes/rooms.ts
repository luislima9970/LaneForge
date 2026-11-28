export function handleRoomRequest(request: Request): Response | undefined {
  const { pathname } = new URL(request.url);

  if (request.method === "POST" && pathname === "/api/rooms") {
    return Response.json({ message: "Create Room route works" });
  }

  return undefined;
}