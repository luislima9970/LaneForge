import { useRoom } from "../hooks/useRoom";

type RoomPageProps = {
    roomId: string;
};

const seats = [1, 2] as const;

export function RoomPage({ roomId }: RoomPageProps) {
    const {
        room,
        mySeat,
        error,
        copyInviteLink,
        inviteFeedback,
        leaveRoom,
        leaving,
        leaveError,
    } = useRoom(roomId);

    return (
        <main>
            <h1>Room lobby</h1>

            {error && <p role="alert">{error}</p>}
            {!error && room === null && <p role="status">Connecting…</p>}

            {room && (
                <ol aria-label="Player seats">
                    {seats.map((seat) => (
                        <li key={seat}>
                            <strong>
                                Seat {seat}{mySeat === seat ? " (you)" : ""}
                            </strong>
                            <p>
                                {room.onlineSeats.includes(seat)
                                    ? "Connected"
                                    : "Waiting for player"}
                            </p>
                        </li>
                    ))}
                </ol>
            )}

            <button type="button" onClick={copyInviteLink}>
                Copy invite link
            </button>
            {inviteFeedback && <p role="status">{inviteFeedback}</p>}

            <button type="button" onClick={leaveRoom} disabled={leaving}>
                {leaving ? "Leaving…" : "Leave room"}
            </button>
            {leaveError && <p role="alert">{leaveError}</p>}
        </main>
    );
}

