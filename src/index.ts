
import { handleRoomRequest } from "./routes/rooms";

export { MyDurableObject } from "./durable-objects/room";

export default {
  async fetch(request, env): Promise<Response> {
    const roomResponse = await handleRoomRequest(request, env);

    return roomResponse ?? new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;

