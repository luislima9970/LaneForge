import { MatchPhaseView } from "../components/match/MatchPhasePreview";
import { BackgroundEffect } from "../effects/BackgroundEffect";

export function RoomPage({ roomId }: { roomId: string }) {
    return (
        <main>
            <BackgroundEffect effectId="forge-sky" />
            <MatchPhaseView key={roomId} roomId={roomId} />
        </main>
    );
}