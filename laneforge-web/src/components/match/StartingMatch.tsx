import { useEffect, useState } from "react";
import type { RoomPlayers } from "../../hooks/useRoom";
import { PlayerBadge } from "../PlayerBadge";
import "./WaitingMatch.css";
import "./StartingMatch.css";

type StartingMatchProps = {
    startsAt: number;
    players: RoomPlayers;
    onLeave: () => Promise<void>;
    leaving: boolean;
    leaveError: string;
};

export function StartingMatch({
    startsAt,
    players,
    onLeave,
    leaving,
    leaveError,
}: StartingMatchProps) {
    const [now, setNow] = useState(() => Date.now());
    const [host, guest] = players;
    const seconds = Math.max(0, Math.ceil((startsAt - now) / 1000));

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 100);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <section className="waiting-match" aria-labelledby="starting-match-title">
            <h1 id="starting-match-title" className="waiting-match-title">
                Match starting
            </h1>

            <div className="waiting-match-players">
                <div className="waiting-match-slot" data-side="left">
                    <PlayerBadge
                        username={host?.username ?? null}
                        avatarUrl={host?.avatarUrl ?? null}
                    />
                </div>

                <span className="waiting-match-vs" aria-hidden="true">VS</span>

                <div className="waiting-match-slot" data-side="right">
                    <PlayerBadge
                        username={guest?.username ?? null}
                        avatarUrl={guest?.avatarUrl ?? null}
                        side="right"
                        empty={guest === null}
                    />
                </div>
            </div>

            <div className="waiting-match-footer">
                <p className="starting-match-countdown" role="status">
                    {seconds > 0 ? (
                        <>
                            <span>Match starts in</span>
                            <strong className="starting-match-number">
                                {seconds}
                            </strong>
                        </>
                    ) : (
                        "Starting match…"
                    )}
                </p>

                <div className="waiting-match-actions">
                    <button
                        type="button"
                        className="waiting-match-cancel"
                        onClick={onLeave}
                        disabled={leaving}
                    >
                        {leaving ? "Leaving…" : "Leave match"}
                    </button>
                </div>

                {leaveError && (
                    <p className="waiting-match-status waiting-match-error" role="alert">
                        {leaveError}
                    </p>
                )}
            </div>
        </section>
    );
}

