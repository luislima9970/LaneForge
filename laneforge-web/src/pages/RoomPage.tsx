import { PlayerSeat } from "../components/PlayerSeat";
import { useRoom } from "../hooks/useRoom";

type RoomPageProps = {
    roomId: string;
};

export function RoomPage({ roomId }: RoomPageProps) {
    const { room, error } = useRoom(roomId);

    if (error) {
        return <main><p role="alert">{error}</p></main>;
    }

    if (room === null) {
        return <main><p role="status">Connecting…</p></main>;
    }

    return (
        <main>
            <h1>Room lobby</h1>

            <ol aria-label="Player seats">
                <li>Seat 1 — {room.onlineSeats.includes(1) ? "Connected" : "Waiting for player"}</li>
                <li>Seat 2 — {room.onlineSeats.includes(2) ? "Connected" : "Waiting for player"}</li>
            </ol>
        </main>
    );
}

