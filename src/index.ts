import { handleAuthRequest } from "./routes/auth";
import { handleRoomRequest } from "./routes/rooms";

export { MyDurableObject } from "./durable-objects/room";

export default {
    async fetch(request, env): Promise<Response> {
        const authResponse = await handleAuthRequest(request, env);

        if (authResponse) {
            return authResponse;
        }

        const roomResponse = await handleRoomRequest(request, env);
        return roomResponse ?? new Response("Not found", { status: 404 });
    },
} satisfies ExportedHandler<Env>;

