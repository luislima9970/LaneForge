import { useEffect, useState } from "react";

export default function RoomTestPage() {
    const [roomInput, setRoomInput] = useState("");
    const [connectedRoomId, setConnectedRoomId] = useState("");
    const [status, setStatus] = useState("");
    const [creating, setCreating] = useState(false);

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
        };

        socket.onclose = (event) => {
            setConnectedRoomId("");
            setStatus(
                event.wasClean
                    ? "Disconnected."
                    : "Connection failed or was lost.",
            );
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

    return (
        <main>
            <h1>Room test</h1>

            <button onClick={createRoom} disabled={creating}>
                {creating ? "Creating…" : "Create Room"}
            </button>

            <form onSubmit={(event) => {
                event.preventDefault();
                joinRoom(roomInput);
            }}>
                <label>
                    Room ID
                    <input
                        value={roomInput}
                        onChange={(event) => setRoomInput(event.target.value)}
                    />
                </label>
                <button type="submit" disabled={!roomInput.trim()}>
                    Join Room
                </button>
            </form>

            {connectedRoomId && <p>Room ID: {connectedRoomId}</p>}
            <p role="status">{status}</p>
        </main>
    );
}

