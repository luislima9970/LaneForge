import { useEffect, useState } from "react";
import "./RoomTestPage.css";

export default function RoomTestPage() {
    const [roomInput, setRoomInput] = useState("");
    const [connectedRoomId, setConnectedRoomId] = useState("");
    const [status, setStatus] = useState("");
    const [onlineCount, setOnlineCount] = useState<number | null>(null);
    const [creating, setCreating] = useState(false);
    const [leaving, setLeaving] = useState(false);

    useEffect(() => {
        if (!connectedRoomId) return;

        const url = new URL(
            `/api/rooms/${encodeURIComponent(connectedRoomId)}/socket`,
            window.location.origin,
        );
        url.protocol = url.protocol === "https:" ? "wss:" : "ws:";

        const socket = new WebSocket(url);

        socket.onmessage = (event) => {
            const message = JSON.parse(event.data);

            if (message.type === "joined") {
                setStatus(`Joined as Player ${message.seat}.`);
            }

            if (message.type === "room_status") {
                setOnlineCount(message.onlineSeats.length);
            }

            if (message.type === "room_closed") {
                socket.onclose = null;
                setConnectedRoomId("");
                setOnlineCount(null);
                setStatus("The host closed the room.");
            }
        };

        socket.onclose = (event) => {
            setConnectedRoomId("");
            setOnlineCount(null);
            setStatus((current) => {
                if (current === "You left the room.") return current;

                return event.wasClean
                    ? "Disconnected."
                    : "Connection failed or was lost.";
            });
        };

        return () => {
            socket.onmessage = null;
            socket.onclose = null;
            socket.close();
        };
    }, [connectedRoomId]);

    function joinRoom(id: string) {
        const roomId = id.trim();
        if (!roomId || roomId === connectedRoomId) return;

        setOnlineCount(null);
        setStatus("Connecting…");
        setConnectedRoomId(roomId);
    }

    async function createRoom() {
        setCreating(true);

        try {
            const response = await fetch("/api/rooms", { method: "POST" });

            if (response.status === 401) {
                setStatus("Sign in on the home page first.");
                return;
            }

            if (!response.ok) throw new Error("Room creation failed");

            const { id } = await response.json();
            setRoomInput(id);
            joinRoom(id);
        } catch {
            setStatus("Could not create the room.");
        } finally {
            setCreating(false);
        }
    }

    async function leaveRoom() {
        if (!connectedRoomId || leaving) return;

        setLeaving(true);

        try {
            const response = await fetch(
                `/api/rooms/${encodeURIComponent(connectedRoomId)}/leave`,
                { method: "POST" },
            );

            if (response.status !== 204) {
                throw new Error("Leave room failed");
            }

            setConnectedRoomId("");
            setOnlineCount(null);
            setStatus("You left the room.");
        } catch {
            setStatus("Could not leave the room. Try again.");
        } finally {
            setLeaving(false);
        }
    }

    return (
        <main className="room-test">
            <h1>Room test</h1>

            <button
                type="button"
                onClick={createRoom}
                disabled={creating || leaving}
            >
                {creating ? "Creating…" : "Create Room"}
            </button>

            <form
                onSubmit={(event) => {
                    event.preventDefault();

                    if (!creating && !leaving) {
                        joinRoom(roomInput);
                    }
                }}
            >
                <label>
                    Room ID
                    <input
                        value={roomInput}
                        onChange={(event) => setRoomInput(event.target.value)}
                    />
                </label>

                <button
                    type="submit"
                    disabled={!roomInput.trim() || creating || leaving}
                >
                    Join Room
                </button>
            </form>

            {connectedRoomId && (
                <>
                    <p>Room ID: {connectedRoomId}</p>
                    <button
                        type="button"
                        onClick={leaveRoom}
                        disabled={leaving || creating}
                    >
                        {leaving ? "Leaving…" : "Leave Room"}
                    </button>
                </>
            )}

            <p role="status">{status}</p>

            {onlineCount !== null && (
                <p role="status">
                    {onlineCount === 2
                        ? "2 players connected"
                        : "Waiting for player"}
                </p>
            )}
        </main>
    );
}

