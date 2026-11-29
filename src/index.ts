import { handleApiRequest } from "./routes/api"
import { handlePageRequest } from "./routes/pages";

export { MyDurableObject } from "./durable-objects/room";

export default {
    async fetch(request, env): Promise<Response> {
        const url = new URL(request.url);

        if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
            return handleApiRequest(request, env, url);
        }

        return handlePageRequest(request, env, url);
    },
} satisfies ExportedHandler<Env>;

