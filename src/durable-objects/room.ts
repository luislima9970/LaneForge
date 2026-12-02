import { DurableObject } from "cloudflare:workers";
import { claimRoomMembership, findActiveRoomMembership, releaseAllRoomMemberships, releaseRoomMembership } from "../db/room";
import { findPublicPlayerById } from "../db/user";
import type { PublicPlayer } from "../db/user";
import { advanceMatch } from "../match/lifecycle";
import type { MatchState } from "../match/state";

const ROOM_LIFETIME_MS = 60 * 60 * 1_000;

type Seat = 1 | 2;

type RoomState = {
    roomId?: string;
    createdAt: number;
    expiresAt?: number;
    player1UserId: string;
    player2UserId: string | null;
    match?: MatchState;
};

type InitializeResult = { roomId: string; created: boolean } | null;
type SeatResult = Seat | "not-found" | "full" | "expired" | "already-in-room";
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
    async initialize(roomId: string, hostUserId: string): Promise<InitializeResult> {
        return this.ctx.blockConcurrencyWhile(async () => {
            const createdAt = Date.now();
            const expiresAt = createdAt + ROOM_LIFETIME_MS;

            const claimed = await claimRoomMembership(
                this.env.laneforge_db,
                { userId: hostUserId, roomId, expiresAt },
                createdAt,
            );

            if (!claimed) {
                const existing = await findActiveRoomMembership(
                    this.env.laneforge_db,
                    hostUserId,
                    Date.now(),
                );

                return existing ? { roomId: existing.roomId, created: false } : null;
            }

            const room: RoomState = {
                roomId,
                createdAt,
                expiresAt,
                player1UserId: hostUserId,
                player2UserId: null,
                match: { phase: "waiting" },
            };

            try {
                await this.saveRoom(room);
            } catch (error) {
                await releaseRoomMembership(
                    this.env.laneforge_db,
                    hostUserId,
                    roomId,
                ).catch((cleanupError) => {
                    console.error("Could not release the host's reservation", cleanupError);
                });
                throw error;
            }

            return { roomId, created: true };
        });
    }

    async fetch(request: Request): Promise<Response> {
        if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
            return new Response("Expected a WebSocket connection", { status: 426 });
        }

        const userId = request.headers.get("X-LaneForge-User-Id");
        const roomId = request.headers.get("X-LaneForge-Room-Id");

        if (!userId) {
            return new Response("Sign in required", { status: 401 });
        }

        if (!roomId) {
            return new Response("Room ID required", { status: 400 });
        }

        const response = await this.ctx.blockConcurrencyWhile(async () => {
            const seat = await this.claimSeat(roomId, userId);

            if (seat === "expired") {
                const room = await this.ctx.storage.get<RoomState>("room");
                if (room) await this.closeRoom(room, "Room expired");

                return new Response("Room not found", { status: 404 });
            }

            if (seat === "not-found") {
                return new Response("Room not found", { status: 404 });
            }

            if (seat === "full") {
                return new Response("Room full", { status: 409 });
            }

            if (seat === "already-in-room") {
                return new Response("You are already in another room", { status: 409 });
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
                await this.closeRoom(room, "Room expired");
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

            await this.saveRoom(room);
            return true;
        });

        if (started) await this.broadcastRoomStatus();
    }

    private async claimSeat(roomId: string, userId: string): Promise<SeatResult> {
        const room = await this.ctx.storage.get<RoomState>("room");
        if (!room) return "not-found";

        const now = Date.now();
        const expiresAt = getRoomExpiry(room);
        if (now >= expiresAt) return "expired";

        const isHost = room.player1UserId === userId;
        const isGuest = room.player2UserId === userId;

        if (!isHost && !isGuest && room.player2UserId !== null) {
            return "full";
        }

        const claimed = await claimRoomMembership(
            this.env.laneforge_db,
            { userId, roomId, expiresAt },
            now,
        );

        if (!claimed) {
            const existing = await findActiveRoomMembership(
                this.env.laneforge_db,
                userId,
                Date.now(),
            );

            if (Date.now() >= expiresAt) return "expired";
            if (existing?.roomId !== roomId) return "already-in-room";
        }

        const joinedAt = Date.now();
        if (joinedAt >= expiresAt) return "expired";

        room.roomId = roomId;

        if (!isHost && !isGuest) {
            room.player2UserId = userId;
            room.match = advanceMatch(room.match ?? { phase: "waiting" }, {
                type: "guest_joined",
                now: joinedAt,
            });
        }

        try {
            await this.saveRoom(room);
        } catch (error) {
            if (claimed) {
                await releaseRoomMembership(
                    this.env.laneforge_db,
                    userId,
                    roomId,
                ).catch((cleanupError) => {
                    console.error("Could not release the seat reservation", cleanupError);
                });
            }

            throw error;
        }

        return isHost ? 1 : 2;
    }

    private async saveRoom(room: RoomState): Promise<void> {
        await this.ctx.storage.transaction(async (txn) => {
            await txn.put("room", room);
            await txn.setAlarm(getNextAlarm(room));
        });
    }

    private async closeRoom(room: RoomState, reason: string): Promise<void> {
        await this.ctx.storage.deleteAll();
        await this.ctx.storage.deleteAlarm();

        if (room.roomId) {
            await releaseAllRoomMemberships(
                this.env.laneforge_db,
                room.roomId,
            ).catch((error) => {
                console.error("Could not release the room memberships", error);
            });
        }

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
                await this.closeRoom(room, "Room expired");
                return "closed";
            }

            if (room.player1UserId === userId) {
                await this.closeRoom(room, "Room closed");
                return "closed";
            }

            room.player2UserId = null;
            room.match = { phase: "waiting" };
            await this.saveRoom(room);

            for (const socket of this.ctx.getWebSockets("seat:2")) {
                if (socket.readyState === WebSocket.OPEN) {
                    socket.close(1000, "Left room");
                }
            }

            if (room.roomId) {
                await releaseRoomMembership(
                    this.env.laneforge_db,
                    userId,
                    room.roomId,
                ).catch((error) => {
                    console.error("Could not release the guest membership", error);
                });
            }

            return "left";
        });

        if (result === "left") await this.broadcastRoomStatus();

        return result;
    }
}

