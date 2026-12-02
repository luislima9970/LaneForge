import { useEffect, useState } from "react";

type Seat = 1 | 2;
type ReconnectDeadlines = [number | null, number | null];

export type MatchState =
    | { phase: "waiting" }
    | { phase: "starting"; startsAt: number }
    | { phase: "active"; startedAt: number }
    | { phase: "reconnecting"; deadlines: ReconnectDeadlines }
    | { phase: "closed" };

export type PublicPlayer = {
    id: string;
    username: string | null;
    avatarUrl: string | null;
};

export type RoomPlayers = [PublicPlayer | null, PublicPlayer | null];

type RoomState = {
    onlineSeats: Seat[];
    match: MatchState;
    players: RoomPlayers;
};

function isSeat(value: unknown): value is Seat {
    return value === 1 || value === 2;
}

function isTimestamp(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value);
}

function isPublicPlayer(value: unknown): value is PublicPlayer | null {
    if (value === null) return true;
    if (typeof value !== "object") return false;

    return (
        "id" in value && typeof value.id === "string" &&
        "username" in value &&
        (value.username === null || typeof value.username === "string") &&
        "avatarUrl" in value &&
        (value.avatarUrl === null || typeof value.avatarUrl === "string")
    );
}

function isMatchState(value: unknown): value is MatchState {
    if (typeof value !== "object" || value === null || !("phase" in value)) {
        return false;
    }

    switch (value.phase) {
        case "waiting":
        case "closed":
            return true;

        case "starting":
            return "startsAt" in value && isTimestamp(value.startsAt);

        case "active":
            return "startedAt" in value && isTimestamp(value.startedAt);

        case "reconnecting": {
            if (!("deadlines" in value) || !Array.isArray(value.deadlines)) {
                return false;
            }

            const { deadlines } = value;
            return deadlines.length === 2 &&
                (deadlines[0] === null || isTimestamp(deadlines[0])) &&
                (deadlines[1] === null || isTimestamp(deadlines[1]));
        }

        default:
            return false;
    }
}

export function useRoom(roomId: string) {
    const [room, setRoom] = useState<RoomState | null>(null);
    const [seat, setSeat] = useState<Seat | null>(null);
    const [error, setError] = useState("");
    const [leaving, setLeaving] = useState(false);
    const [leaveError, setLeaveError] = useState("");

    useEffect(() => {
        const url = new URL(
            `/api/rooms/${encodeURIComponent(roomId)}/socket`,
            window.location.origin,
        );
        url.protocol = url.protocol === "https:" ? "wss:" : "ws:";

        const socket = new WebSocket(url);
        let roomClosed = false;

        function handleMessage(event: MessageEvent) {
            if (roomClosed) return;

            try {
                const message = JSON.parse(event.data);

                switch (message?.type) {
                    case "joined":
                        if (isSeat(message.seat)) setSeat(message.seat);
                        break;

                    case "room_status": {
                        const { onlineSeats, match, players } = message;

                        if (
                            !Array.isArray(onlineSeats) ||
                            !onlineSeats.every(isSeat) ||
                            !isMatchState(match) ||
                            !Array.isArray(players) ||
                            players.length !== 2 ||
                            !isPublicPlayer(players[0]) ||
                            !isPublicPlayer(players[1])
                        ) {
                            setError("Could not read the room update.");
                            return;
                        }

                        roomClosed = match.phase === "closed";

                        setRoom({
                            onlineSeats,
                            match,
                            players: [players[0], players[1]],
                        });
                        setError("");
                        break;
                    }

                    case "room_closed":
                        roomClosed = true;
                        setRoom({
                            onlineSeats: [],
                            match: { phase: "closed" },
                            players: [null, null],
                        });
                        setError("");
                        break;
                }
            } catch {
                setError("Could not read the room update.");
            }
        }

        function handleClose() {
            if (!roomClosed) {
                setError("The room connection was closed.");
            }
        }

        socket.addEventListener("message", handleMessage);
        socket.addEventListener("close", handleClose);

        return () => {
            socket.removeEventListener("message", handleMessage);
            socket.removeEventListener("close", handleClose);
            socket.close();
        };
    }, [roomId]);

    async function leaveRoom(): Promise<boolean> {
        if (leaving || !room || room.match.phase === "closed") return false;

        setLeaving(true);
        setLeaveError("");

        try {
            const response = await fetch(
                `/api/rooms/${encodeURIComponent(roomId)}/leave`,
                { method: "POST" },
            );

            if (!response.ok) {
                setLeaveError("Could not leave the room. Please try again.");
                return false;
            }

            return true;
        } catch {
            setLeaveError("Could not connect to Laneforge. Please try again.");
            return false;
        } finally {
            setLeaving(false);
        }
    }

    return { room, seat, error, leaving, leaveError, leaveRoom };
}

