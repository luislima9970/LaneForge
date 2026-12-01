import { useRoom } from "../hooks/useRoom";
import { ActiveMatch } from "./match/ActiveMatch";
import { ClosedMatch } from "./match/ClosedMatch";
import { StartingMatch } from "./match/StartingMatch";
import { WaitingMatch } from "./match/WaitingMatch";

export function MatchPhaseView({ roomId }: { roomId: string }) {
    const { room, error } = useRoom(roomId);

    if (room === null) {
        return error
            ? <p role="alert">{error}</p>
            : <p role="status">Connecting…</p>;
    }

    const { match, players } = room;

    switch (match.phase) {
        case "waiting":
            return <WaitingMatch players={players} />;
        case "starting":
            return <StartingMatch startsAt={match.startsAt} players={players}/>;
        case "active":
            return <ActiveMatch />;
        case "closed":
            return <ClosedMatch />;
    }
}

