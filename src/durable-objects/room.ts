import { DurableObject } from "cloudflare:workers";
import { claimRoomMembership, findActiveRoomMembership, releaseAllRoomMemberships, releaseRoomMembership } from "../db/room";
import { findPublicPlayerById } from "../db/user";
import type { PublicPlayer } from "../db/user";
import { advanceMatch, hasReconnectExpired, updateMatchPresence } from "../match/lifecycle";
import type { MatchState, ReconnectReturns, Seat } from "../match/state";

const ROOM_LIFETIME_MS = 60 * 60 * 1_000;

type RoomState = {
    roomId?: string;
    createdAt: number;
    expiresAt?: number;
    player1UserId: string;
    player2UserId: string | null;
    match?: MatchState;
    reconnectReturns?: ReconnectReturns;
};

type InitializeResult = { roomId: string; created: boolean } | null;
type JoinResult = Seat | "full" | "already-in-room" | "closed";
type LeaveResult = "left" | "closed" | "not-found";

function getRoomExpiry(room: RoomState): number {
    return room.expiresAt ?? room.createdAt + ROOM_LIFETIME_MS;
}

function getNextAlarm(room: RoomState): number {
    let next = getRoomExpiry(room);

    if (room.match?.phase === "starting") {
        next = Math.min(next, room.match.startsAt);
    }

    if (room.match?.phase === "reconnecting") {
        for (const deadline of room.match.deadlines) {
            if (deadline !== null) next = Math.min(next, deadline);
        }
    }

    return next;
}

function getExpiryReason(room: RoomState, now: number): string | null {
    if (now >= getRoomExpiry(room)) return "Room expired";
    if (room.match && hasReconnectExpired(room.match, now)) {
        return "Reconnect window expired";
    }

    return null;
}

function getSeat(room: RoomState, userId: string): Seat | null {
    if (room.player1UserId === userId) return 1;
    if (room.player2UserId === userId) return 2;
    return null;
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
                reconnectReturns: [0, 0],
            };

            try {
                await this.saveRoom(room);
            } catch (error) {
                await this.releaseMembership(hostUserId, roomId);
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
            const room = await this.ctx.storage.get<RoomState>("room");

            if (!room) {
                return new Response("Room not found", { status: 404 });
            }

            const result = await this.joinRoom(room, roomId, userId);

            if (result === "closed") {
                return new Response("Room not found", { status: 404 });
            }

            if (result === "full") {
                return new Response("Room full", { status: 409 });
            }

            if (result === "already-in-room") {
                return new Response("You are already in another room", { status: 409 });
            }

            const { 0: client, 1: server } = new WebSocketPair();
            this.ctx.acceptWebSocket(server, [`seat:${result}`]);
            server.send(JSON.stringify({ type: "joined", seat: result }));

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

        const open = await this.ctx.blockConcurrencyWhile(async () => {
            const room = await this.ctx.storage.get<RoomState>("room");
            if (!room) return false;

            return this.applyMatchPresence(
                room,
                this.getOnlineSeats(new Set([socket])),
                Date.now(),
            );
        });

        if (open) await this.broadcastRoomStatus(socket);
    }

    async alarm(): Promise<void> {
        const open = await this.ctx.blockConcurrencyWhile(async () => {
            const room = await this.ctx.storage.get<RoomState>("room");
            if (!room) return false;

            const now = Date.now();

            if (!await this.applyMatchPresence(room, this.getOnlineSeats(), now)) {
                return false;
            }

            room.match = advanceMatch(room.match ?? { phase: "waiting" }, {
                type: "countdown_elapsed",
                now,
            });

            await this.saveRoom(room);
            return true;
        });

        if (open) await this.broadcastRoomStatus();
    }

    private async joinRoom(
        room: RoomState,
        roomId: string,
        userId: string,
    ): Promise<JoinResult> {
        const now = Date.now();
        const expiryReason = getExpiryReason(room, now);

        if (expiryReason) {
            await this.closeRoom(room, expiryReason);
            return "closed";
        }

        const existingSeat = getSeat(room, userId);

        if (existingSeat === null && room.player2UserId !== null) {
            return "full";
        }

        const claimed = await claimRoomMembership(
            this.env.laneforge_db,
            { userId, roomId, expiresAt: getRoomExpiry(room) },
            now,
        );

        if (!claimed) {
            const existing = await findActiveRoomMembership(
                this.env.laneforge_db,
                userId,
                Date.now(),
            );

            if (existing?.roomId !== roomId) return "already-in-room";
        }

        const joinedAt = Date.now();
        const seat = existingSeat ?? 2;
        room.roomId = roomId;

        if (existingSeat === null) {
            room.player2UserId = userId;
            room.match = advanceMatch(room.match ?? { phase: "waiting" }, {
                type: "guest_joined",
                now: joinedAt,
            });
        }

        const onlineSeats = this.getOnlineSeats();
        onlineSeats.add(seat);

        try {
            const open = await this.applyMatchPresence(room, onlineSeats, joinedAt);
            return open ? seat : "closed";
        } catch (error) {
            if (claimed) await this.releaseMembership(userId, roomId);
            throw error;
        }
    }

    private async applyMatchPresence(
        room: RoomState,
        onlineSeats: ReadonlySet<Seat>,
        now: number,
    ): Promise<boolean> {
        const expiryReason = getExpiryReason(room, now);

        if (expiryReason) {
            await this.closeRoom(room, expiryReason);
            return false;
        }

        const result = updateMatchPresence(
            room.match ?? { phase: "waiting" },
            room.reconnectReturns ?? [0, 0],
            onlineSeats,
            now,
        );

        if (result.match.phase === "closed") {
            await this.closeRoom(room, "Reconnect limit reached");
            return false;
        }

        room.match = result.match;
        room.reconnectReturns = result.returns;
        await this.saveRoom(room);
        return true;
    }

    private getOnlineSeats(excluded: ReadonlySet<WebSocket> = new Set()): Set<Seat> {
        const onlineSeats = new Set<Seat>();

        for (const socket of this.ctx.getWebSockets()) {
            if (excluded.has(socket) || socket.readyState !== WebSocket.OPEN) {
                continue;
            }

            const tags = this.ctx.getTags(socket);
            if (tags.includes("seat:1")) onlineSeats.add(1);
            if (tags.includes("seat:2")) onlineSeats.add(2);
        }

        return onlineSeats;
    }

    private async saveRoom(room: RoomState): Promise<void> {
        await this.ctx.storage.transaction(async (txn) => {
            await txn.put("room", room);
            await txn.setAlarm(getNextAlarm(room));
        });
    }

    private async releaseMembership(userId: string, roomId: string): Promise<void> {
        await releaseRoomMembership(this.env.laneforge_db, userId, roomId)
            .catch((error) => {
                console.error("Could not release the room membership", error);
            });
    }

    private async closeRoom(room: RoomState, reason: string): Promise<void> {
        await this.ctx.storage.deleteAll();
        await this.ctx.storage.deleteAlarm();

        if (room.roomId) {
            await releaseAllRoomMemberships(this.env.laneforge_db, room.roomId)
                .catch((error) => {
                    console.error("Could not release the room memberships", error);
                });
        }

        const message = JSON.stringify({ type: "room_closed", reason });

        for (const socket of this.ctx.getWebSockets()) {
            if (socket.readyState !== WebSocket.OPEN) continue;

            try {
                socket.send(message);
                socket.close(1000, reason);
            } catch (error) {
                console.error("Could not notify a socket that the room closed", error);
            }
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

            // Read the latest state after loading player profiles from D1.
            room = await this.ctx.storage.get<RoomState>("room");
            if (!room || getExpiryReason(room, Date.now())) return;

            if (room.player1UserId !== player1UserId || room.player2UserId !== player2UserId) {
                continue;
            }

            const excluded = disconnectedSocket ? new Set([disconnectedSocket]) : new Set<WebSocket>();

            const message = JSON.stringify({
                type: "room_status",
                onlineSeats: [...this.getOnlineSeats(excluded)].sort(),
                match: room.match ?? { phase: "waiting" },
                players,
            });

            for (const socket of this.ctx.getWebSockets()) {
                if (!excluded.has(socket) && socket.readyState === WebSocket.OPEN) {
                    socket.send(message);
                }
            }

            return;
        }
    }

    async leave(userId: string): Promise<LeaveResult> {
        const result = await this.ctx.blockConcurrencyWhile(async (): Promise<LeaveResult> => {
            const room = await this.ctx.storage.get<RoomState>("room");
            if (!room) return "not-found";

            const seat = getSeat(room, userId);
            if (seat === null) return "not-found";

            const now = Date.now();
            const expiryReason = getExpiryReason(room, now);

            if (expiryReason) {
                await this.closeRoom(room, expiryReason);
                return "closed";
            }

            const phase = room.match?.phase ?? "waiting";

            if (phase === "waiting" && seat === 1) {
                await this.closeRoom(room, "Room closed");
                return "closed";
            }

            const departingSockets = new Set(this.ctx.getWebSockets(`seat:${seat}`));

            if (phase === "waiting") {
                room.player2UserId = null;
                await this.saveRoom(room);

                if (room.roomId) {
                    await this.releaseMembership(userId, room.roomId);
                }
            } else {
                const open = await this.applyMatchPresence(
                    room,
                    this.getOnlineSeats(departingSockets),
                    now,
                );

                if (!open) return "closed";
            }

            for (const socket of departingSockets) {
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

