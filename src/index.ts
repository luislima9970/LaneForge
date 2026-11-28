import { DurableObject } from "cloudflare:workers";
import { handleRoomRequest } from "./routes/rooms";

export class MyDurableObject extends DurableObject<Env> {
  async initialize(): Promise<void> {
    await this.ctx.storage.put("createdAt", Date.now());
  }
}

export default {
  fetch(request): Response {
    const roomResponse = handleRoomRequest(request);

    return roomResponse ?? new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;

