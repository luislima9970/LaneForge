import { useRoom } from "../hooks/useRoom";
import { ActiveMatch } from "./match/ActiveMatch";
import { ClosedMatch } from "./match/ClosedMatch";
import { ReconnectingMatch } from "./match/ReconnectingMatch";
import { StartingMatch } from "./match/StartingMatch";
import { WaitingMatch } from "./match/WaitingMatch";

export function MatchPhaseView({ roomId }: { roomId: string }) {
    const { room, seat, error, leaveRoom, leaving, leaveError } = useRoom(roomId);

    if (room === null) {
        return error
            ? <p role="alert">{error}</p>
            : <p role="status">Connecting…</p>;
    }

    async function handleLeave() {
        if (await leaveRoom()) {
            window.location.replace("/");
        }
    }

    const { match, players } = room;

    switch (match.phase) {
        case "waiting":
            return (
                <WaitingMatch
                    players={players}
                    onCancel={seat === 1 ? handleLeave : undefined}
                    leaving={leaving}
                    leaveError={leaveError}
                />
            );

        case "starting":
            return (
                <StartingMatch
                    startsAt={match.startsAt}
                    players={players}
                    onLeave={handleLeave}
                    leaving={leaving}
                    leaveError={leaveError}
                />
            );

        case "active":
            return <ActiveMatch />;

        case "reconnecting":
            return (
                <ReconnectingMatch
                    deadlines={match.deadlines}
                    onLeave={handleLeave}
                    leaving={leaving}
                    leaveError={leaveError}
                />
            );

        case "closed":
            return <ClosedMatch />;
    }
}

