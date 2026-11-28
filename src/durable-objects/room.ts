import { DurableObject } from "cloudflare:workers";

type Seat = 1 | 2;

export class MyDurableObject extends DurableObject<Env> {
    async initialize(): Promise<void> {
        await this.ctx.storage.put("createdAt", Date.now());
    }

    async fetch(request: Request): Promise<Response> {
        if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
            return new Response("Expected a WebSocket connection", { status: 426 });
        }

        const createdAt = await this.ctx.storage.get<number>("createdAt");

        if (createdAt === undefined) {
            return new Response("Room not found", { status: 404 });
        }

        const seat = this.findOpenSeat();

        if (seat === undefined) {
            return new Response("Room full", { status: 409 });
        }

        const { 0: client, 1: server } = new WebSocketPair();

        this.ctx.acceptWebSocket(server, [`seat:${seat}`]);
        server.send(JSON.stringify({ type: "joined", seat }));

        return new Response(null, { status: 101, webSocket: client });
    }

    private findOpenSeat(): Seat | undefined {
        const seats: Seat[] = [1, 2];

        return seats.find((seat) =>
            this.ctx.getWebSockets(`seat:${seat}`).every(
                (socket) => socket.readyState !== WebSocket.OPEN,
            ),
        );
    }
}

