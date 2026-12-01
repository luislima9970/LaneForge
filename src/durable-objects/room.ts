import { DurableObject } from "cloudflare:workers";
import { findPublicPlayerById } from "../db/user";
import type { PublicPlayer } from "../db/user";
import { advanceMatch } from "../match/lifecycle";
import type { MatchState } from "../match/state";

type Seat = 1 | 2;

type RoomState = {
    createdAt: number;
    player1UserId: string;
    player2UserId: string | null;
    match?: MatchState;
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
                match: { phase: "waiting" },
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
        await this.broadcastRoomStatus();

        return new Response(null, { status: 101, webSocket: client });
    }

    async webSocketClose(socket: WebSocket, code: number, reason: string): Promise<void> {
        if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) {
            socket.close(code, reason);
        } else {
            socket.close();
        }

        await this.broadcastRoomStatus(socket);
    }

    async alarm(): Promise<void> {
        const started = await this.ctx.storage.transaction(async (txn) => {
            const room = await txn.get<RoomState>("room");

            if (!room || room.match?.phase !== "starting") return false;

            const match = advanceMatch(room.match, {
                type: "countdown_elapsed",
                now: Date.now(),
            });

            if (match.phase === "starting") {
                await txn.setAlarm(match.startsAt);
                return false;
            }

            room.match = match;
            await txn.put("room", room);
            return true;
        });

        if (started) await this.broadcastRoomStatus();
    }

    private async claimSeat(userId: string): Promise<SeatResult> {
        return this.ctx.storage.transaction(async (txn) => {
            const room = await txn.get<RoomState>("room");

            if (!room) return "not-found";
            if (room.player1UserId === userId) return 1;
            if (room.player2UserId === userId) return 2;
            if (room.player2UserId !== null) return "full";

            const match = advanceMatch(room.match ?? { phase: "waiting" }, {
                type: "guest_joined",
                now: Date.now(),
            });

            room.player2UserId = userId;
            room.match = match;
            await txn.put("room", room);

            if (match.phase === "starting") {
                await txn.setAlarm(match.startsAt);
            }

            return 2;
        });
    }

    private async loadPublicPlayer(userId: string | null): Promise<PublicPlayer | null> {
        if (userId === null) return null;

        try {
            return await findPublicPlayerById(this.env.laneforge_db, userId);
        } catch (error) {
            console.error("Could not load a room player's profile", error);
            return { id: userId, username: null, avatarUrl: null };
        }
    }

    private async broadcastRoomStatus(disconnectedSocket?: WebSocket): Promise<void> {
        let room = await this.ctx.storage.get<RoomState>("room");

        while (room) {
            const { player1UserId, player2UserId } = room;
            const players = await Promise.all([
                this.loadPublicPlayer(player1UserId),
                this.loadPublicPlayer(player2UserId),
            ]);

            // A seat or match phase can change while D1 is loading the profiles.
            room = await this.ctx.storage.get<RoomState>("room");
            if (!room) return;

            if (room.player1UserId !== player1UserId || room.player2UserId !== player2UserId) {
                continue;
            }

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

            const message = JSON.stringify({
                type: "room_status",
                onlineSeats,
                match: room.match ?? { phase: "waiting" },
                players,
            });

            for (const socket of openSockets) {
                socket.send(message);
            }

            return;
        }
    }

    async leave(userId: string): Promise<"left" | "closed" | "not-found"> {
        return this.ctx.blockConcurrencyWhile(async () => {
            const room = await this.ctx.storage.get<RoomState>("room");
            if (!room) return "not-found";

            if (room.player1UserId === userId) {
                await this.ctx.storage.deleteAlarm();
                await this.ctx.storage.deleteAll();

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
            room.match = { phase: "waiting" };
            await this.ctx.storage.put("room", room);
            await this.ctx.storage.deleteAlarm();

            for (const socket of this.ctx.getWebSockets("seat:2")) {
                if (socket.readyState === WebSocket.OPEN) {
                    socket.close(1000, "Left room");
                }
            }

            await this.broadcastRoomStatus();
            return "left";
        });
    }
}

