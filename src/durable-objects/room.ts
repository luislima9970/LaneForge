import { DurableObject } from "cloudflare:workers";

type Seat = 1 | 2;

type RoomState = {
    createdAt: number;
    player1UserId: string;
    player2UserId: string | null;
};

type SeatResult = Seat | "not-found" | "full";

export class MyDurableObject extends DurableObject<Env> {

    async initialize(hostUserId: string): Promise<void> {
        await this.ctx.storage.transaction(async (txn) => {
            const existingRoom = await txn.get<RoomState>("room");
            if (existingRoom) return;

            await txn.put<RoomState>("room", {
                createdAt: Date.now(),
                player1UserId: hostUserId,
                player2UserId: null,
            });
        });
    }

    async fetch(request: Request): Promise<Response> {
        if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
            return new Response("Expected a WebSocket connection", { status: 426 });
        }

        const userId = request.headers.get("X-LaneForge-User-Id");

        if (!userId) {
            return new Response("Sign in required", { status: 401 });
        }

        const seat = await this.claimSeat(userId);

        if (seat === "not-found") {
            return new Response("Room not found", { status: 404 });
        }

        if (seat === "full") {
            return new Response("Room full", { status: 409 });
        }

        const { 0: client, 1: server } = new WebSocketPair();

        this.ctx.acceptWebSocket(server, [`seat:${seat}`]);
        server.send(JSON.stringify({ type: "joined", seat }));
        this.broadcastRoomStatus();

        return new Response(null, { status: 101, webSocket: client });
    }

    webSocketClose(socket: WebSocket): void {
        this.broadcastRoomStatus(socket);
    }

    private async claimSeat(userId: string): Promise<SeatResult> {
        return this.ctx.storage.transaction(async (txn) => {
            const room = await txn.get<RoomState>("room");

            if (!room) return "not-found";
            if (room.player1UserId === userId) return 1;
            if (room.player2UserId === userId) return 2;
            if (room.player2UserId !== null) return "full";

            room.player2UserId = userId;
            await txn.put("room", room);

            return 2;
        });
    }

    private broadcastRoomStatus(disconnectedSocket?: WebSocket): void {
        const openSockets = this.ctx.getWebSockets().filter(
            (socket) =>
                socket !== disconnectedSocket &&
                socket.readyState === WebSocket.OPEN,
        );

        const seats: Seat[] = [1, 2];
        const onlineSeats = seats.filter((seat) =>
            openSockets.some((socket) =>
                this.ctx.getTags(socket).includes(`seat:${seat}`),
            ),
        );

        const message = JSON.stringify({ type: "room_status", onlineSeats });

        for (const socket of openSockets) {
            socket.send(message);
        }
    }


    async leave(userId: string): Promise<"left" | "closed" | "not-found"> {
        return this.ctx.blockConcurrencyWhile(async () => {
            const room = await this.ctx.storage.get<RoomState>("room");
            if (!room) return "not-found";

            if (room.player1UserId === userId) {
                await this.ctx.storage.delete("room");

                for (const socket of this.ctx.getWebSockets()) {
                    if (socket.readyState === WebSocket.OPEN) {
                        socket.send(JSON.stringify({ type: "room_closed" }));
                        socket.close(1000, "Room closed");
                    }
                }

                return "closed";
            }

            if (room.player2UserId !== userId) return "not-found";

            room.player2UserId = null;
            await this.ctx.storage.put("room", room);

            for (const socket of this.ctx.getWebSockets("seat:2")) {
                if (socket.readyState === WebSocket.OPEN) {
                    socket.close(1000, "Left room");
                }
            }

            this.broadcastRoomStatus();
            return "left";
        });
    }
}

