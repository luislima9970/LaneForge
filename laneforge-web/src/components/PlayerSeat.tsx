import type { RoomPlayer } from "../hooks/useRoom";

type PlayerSeatProps = {
    seatNumber: number;
    player: RoomPlayer | null;
};

export function PlayerSeat({ seatNumber, player }: PlayerSeatProps) {
    return (
        <li className="player-seat">
            <h2>Seat {seatNumber}</h2>

            {player === null ? (
                <p>Waiting for player</p>
            ) : (
                <div className="player-seat-occupant" key={player.username}>
                    <strong>{player.username}</strong>
                    <p>{player.connected ? "Connected" : "Reconnecting…"}</p>
                </div>
            )}
        </li>
    );
}

