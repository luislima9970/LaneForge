
import { handleRoomRequest } from "./routes/rooms";

export { MyDurableObject } from "./durable-objects/room";

export default {
  fetch(request): Response {
    const roomResponse = handleRoomRequest(request);

    return roomResponse ?? new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;

