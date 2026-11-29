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
    const [error, setError] = useState("");

    useEffect(() => {
        setRoom(null);
        setError("");

        const url = new URL(
            `/api/rooms/${encodeURIComponent(roomId)}/socket`,
            window.location.origin,
        );
        url.protocol = url.protocol === "https:" ? "wss:" : "ws:";

        const socket = new WebSocket(url);

        function handleMessage(event: MessageEvent) {
            try {
                const message = JSON.parse(event.data);

                if (message?.type !== "room_status") return;

                const onlineSeats: unknown = message.onlineSeats;

                if (
                    !Array.isArray(onlineSeats) ||
                    !onlineSeats.every((seat): seat is Seat => seat === 1 || seat === 2)
                ) {
                    setError("Could not read the room update.");
                    return;
                }

                setRoom({ onlineSeats });
                setError("");
            } catch {
                setError("Could not read the room update.");
            }
        }

        function handleClose() {
            setError("The room connection was closed.");
        }

        socket.addEventListener("message", handleMessage);
        socket.addEventListener("close", handleClose);

        return () => {
            socket.removeEventListener("message", handleMessage);
            socket.removeEventListener("close", handleClose);
            socket.close();
        };
    }, [roomId]);

    return { room, error };
}

