import { useEffect, useState } from "react";

export type RoomPlayer = {
    username: string;
    connected: boolean;
};

type Seat = 1 | 2;

type RoomState = {
    onlineSeats: Seat[];
};

export function useRoom(roomId: string) {
    const [room, setRoom] = useState<RoomState | null>(null);
    const [mySeat, setMySeat] = useState<Seat | null>(null);
    const [error, setError] = useState("");
    const [leaving, setLeaving] = useState(false);
    const [leaveError, setLeaveError] = useState("");
    const [inviteFeedback, setInviteFeedback] = useState("");

    const roomApiPath = `/api/rooms/${encodeURIComponent(roomId)}`;
    const inviteUrl = new URL(
        `/rooms/${encodeURIComponent(roomId)}`,
        window.location.origin,
    ).href;

    useEffect(() => {
        setRoom(null);
        setMySeat(null);
        setError("");

        const url = new URL(`${roomApiPath}/socket`, window.location.origin);
        url.protocol = url.protocol === "https:" ? "wss:" : "ws:";

        const socket = new WebSocket(url);

        function handleMessage(event: MessageEvent) {
            try {
                const message = JSON.parse(event.data);

                switch (message?.type) {
                    case "joined":
                        if (message.seat === 1 || message.seat === 2) {
                            setMySeat(message.seat);
                        }
                        break;

                    case "room_status": {
                        const onlineSeats: unknown = message.onlineSeats;

                        if (
                            !Array.isArray(onlineSeats) ||
                            !onlineSeats.every(
                                (seat): seat is Seat => seat === 1 || seat === 2,
                            )
                        ) {
                            setError("Could not read the room update.");
                            return;
                        }

                        setRoom({ onlineSeats });
                        setError("");
                        break;
                    }

                    case "room_closed":
                        window.location.replace("/");
                        break;
                }
            } catch {
                setError("Could not read the room update.");
            }
        }

        function handleClose() {
            setRoom(null);
            setError("The room connection was closed.");
        }

        socket.addEventListener("message", handleMessage);
        socket.addEventListener("close", handleClose);

        return () => {
            socket.removeEventListener("message", handleMessage);
            socket.removeEventListener("close", handleClose);
            socket.close();
        };
    }, [roomApiPath]);

    async function copyInviteLink() {
        try {
            await navigator.clipboard.writeText(inviteUrl);
            setInviteFeedback("Invite link copied.");
        } catch {
            setInviteFeedback("Could not copy the link. Copy it from the address bar.");
        }
    }

    async function leaveRoom() {
        if (leaving) return;

        setLeaving(true);
        setLeaveError("");

        try {
            const response = await fetch(`${roomApiPath}/leave`, {
                method: "POST",
            });

            if (response.status === 401) {
                window.location.replace("/login");
                return;
            }

            if (response.status === 204 || response.status === 404) {
                window.location.replace("/");
                return;
            }

            setLeaveError("Could not leave the room. Please try again.");
        } catch {
            setLeaveError("Could not reach Laneforge. Please try again.");
        } finally {
            setLeaving(false);
        }
    }

    return {
        room,
        mySeat,
        error,
        inviteUrl,
        copyInviteLink,
        inviteFeedback,
        leaveRoom,
        leaving,
        leaveError,
    };
}

