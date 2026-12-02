import { DurableObject } from "cloudflare:workers";
import { findPublicPlayerById } from "../db/user";
import type { PublicPlayer } from "../db/user";
import { advanceMatch } from "../match/lifecycle";
import type { MatchState } from "../match/state";

const ROOM_LIFETIME_MS = 60 * 60 * 1_000;

type Seat = 1 | 2;

type RoomState = {
    createdAt: number;
    expiresAt?: number;
    player1UserId: string;
    player2UserId: string | null;
    match?: MatchState;
};

type SeatResult = Seat | "not-found" | "full" | "expired";
type LeaveResult = "left" | "closed" | "not-found";

function getRoomExpiry(room: RoomState): number {
    return room.expiresAt ?? room.createdAt + ROOM_LIFETIME_MS;
}

function getNextAlarm(room: RoomState): number {
    const expiresAt = getRoomExpiry(room);

    if (room.match?.phase === "starting") {
        return Math.min(expiresAt, room.match.startsAt);
    }

    return expiresAt;
}

export class MyDurableObject extends DurableObject<Env> {
    async initialize(hostUserId: string): Promise<void> {
        await this.ctx.storage.transaction(async (txn) => {
            const existingRoom = await txn.get<RoomState>("room");
            if (existingRoom) return;

            const createdAt = Date.now();
            const room: RoomState = {
                createdAt,
                expiresAt: createdAt + ROOM_LIFETIME_MS,
                player1UserId: hostUserId,
                player2UserId: null,
                match: { phase: "waiting" },
            };

            await txn.put("room", room);
            await txn.setAlarm(getNextAlarm(room));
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

        const response = await this.ctx.blockConcurrencyWhile(async () => {
            const seat = await this.claimSeat(userId);

            if (seat === "expired") {
                await this.closeRoom("Room expired");
                return new Response("Room not found", { status: 404 });
            }

            if (seat === "not-found") {
                return new Response("Room not found", { status: 404 });
            }

            if (seat === "full") {
                return new Response("Room full", { status: 409 });
            }

            const { 0: client, 1: server } = new WebSocketPair();

            this.ctx.acceptWebSocket(server, [`seat:${seat}`]);
            server.send(JSON.stringify({ type: "joined", seat }));

            return new Response(null, { status: 101, webSocket: client });
        });

        if (response.status === 101) {
            await this.broadcastRoomStatus();
        }

        return response;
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
        const started = await this.ctx.blockConcurrencyWhile(async () => {
            const room = await this.ctx.storage.get<RoomState>("room");
            if (!room) return false;

            const now = Date.now();

            if (now >= getRoomExpiry(room)) {
                await this.closeRoom("Room expired");
                return false;
            }

            if (room.match?.phase !== "starting" || now < room.match.startsAt) {
                await this.ctx.storage.setAlarm(getNextAlarm(room));
                return false;
            }

            room.match = advanceMatch(room.match, {
                type: "countdown_elapsed",
                now,
            });

            await this.ctx.storage.transaction(async (txn) => {
                await txn.put("room", room);
                await txn.setAlarm(getNextAlarm(room));
            });

            return true;
        });

        if (started) await this.broadcastRoomStatus();
    }

    private async claimSeat(userId: string): Promise<SeatResult> {
        return this.ctx.storage.transaction(async (txn) => {
            const room = await txn.get<RoomState>("room");
            if (!room) return "not-found";

            const now = Date.now();
            if (now >= getRoomExpiry(room)) return "expired";

            if (room.player1UserId === userId || room.player2UserId === userId) {
                await txn.setAlarm(getNextAlarm(room));
                return room.player1UserId === userId ? 1 : 2;
            }

            if (room.player2UserId !== null) return "full";

            room.player2UserId = userId;
            room.match = advanceMatch(room.match ?? { phase: "waiting" }, {
                type: "guest_joined",
                now,
            });

            await txn.put("room", room);
            await txn.setAlarm(getNextAlarm(room));

            return 2;
        });
    }

    private async closeRoom(reason: string): Promise<void> {
        await this.ctx.storage.deleteAll();
        await this.ctx.storage.deleteAlarm();

        const message = JSON.stringify({ type: "room_closed", reason });

        for (const socket of this.ctx.getWebSockets()) {
            if (socket.readyState !== WebSocket.OPEN) continue;

            socket.send(message);
            socket.close(1000, reason);
        }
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

            // A seat or match phase can change while D1 loads the profiles.
            room = await this.ctx.storage.get<RoomState>("room");
            if (!room || Date.now() >= getRoomExpiry(room)) return;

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

    async leave(userId: string): Promise<LeaveResult> {
        const result = await this.ctx.blockConcurrencyWhile(async (): Promise<LeaveResult> => {
            const room = await this.ctx.storage.get<RoomState>("room");
            if (!room) return "not-found";

            if (room.player1UserId !== userId && room.player2UserId !== userId) {
                return "not-found";
            }

            if (Date.now() >= getRoomExpiry(room)) {
                await this.closeRoom("Room expired");
                return "closed";
            }

            if (room.player1UserId === userId) {
                await this.closeRoom("Room closed");
                return "closed";
            }

            room.player2UserId = null;
            room.match = { phase: "waiting" };

            await this.ctx.storage.transaction(async (txn) => {
                await txn.put("room", room);
                await txn.setAlarm(getNextAlarm(room));
            });

            for (const socket of this.ctx.getWebSockets("seat:2")) {
                if (socket.readyState === WebSocket.OPEN) {
                    socket.close(1000, "Left room");
                }
            }

            return "left";
        });

        if (result === "left") await this.broadcastRoomStatus();

        return result;
    }
}

