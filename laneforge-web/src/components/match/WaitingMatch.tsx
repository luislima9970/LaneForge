import { useState } from "react";
import type { RoomPlayers } from "../../hooks/useRoom";
import { PlayerBadge } from "../PlayerBadge";
import "./WaitingMatch.css";

const DEFAULT_HINT = "Share the invite link to bring an opponent in.";

type WaitingMatchProps = {
    players: RoomPlayers;
    onCancel?: (() => Promise<void>) | undefined;
    leaving: boolean;
    leaveError: string;
};

export function WaitingMatch({
    players,
    onCancel,
    leaving,
    leaveError,
}: WaitingMatchProps) {
    const [feedback, setFeedback] = useState("");
    const [host, guest] = players;

    async function copyInviteLink() {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setFeedback("Invite link copied.");
        } catch {
            setFeedback("Could not copy the invite link.");
        }
    }

    return (
        <section className="waiting-match" aria-labelledby="waiting-match-title">
            <h1 id="waiting-match-title" className="waiting-match-title fade-in">
                Waiting for opponent
            </h1>

            <div className="waiting-match-players">
                <div className="waiting-match-slot waiting-match-host slide-in-left" data-side="left">
                    <PlayerBadge
                        username={host?.username ?? null}
                        avatarUrl={host?.avatarUrl ?? null}
                    />
                </div>

                <span className="waiting-match-vs fade-in" aria-hidden="true">VS</span>

                <div className="waiting-match-slot waiting-match-guest slide-in-right" data-side="right">
                    <PlayerBadge
                        username={guest?.username ?? null}
                        avatarUrl={guest?.avatarUrl ?? null}
                        side="right"
                        empty={guest === null}
                    />
                </div>
            </div>

            <div className="waiting-match-footer fade-in">
                <div className="waiting-match-actions">
                    <button
                        type="button"
                        className="waiting-match-copy"
                        onClick={copyInviteLink}
                        disabled={leaving}
                    >
                        Copy invite link
                    </button>

                    {onCancel && (
                        <button
                            type="button"
                            className="waiting-match-cancel"
                            onClick={onCancel}
                            disabled={leaving}
                        >
                            {leaving ? "Cancelling…" : "Cancel room"}
                        </button>
                    )}
                </div>

                <p className="waiting-match-status" role="status">
                    {feedback || DEFAULT_HINT}
                </p>

                {leaveError && (
                    <p className="waiting-match-status waiting-match-error" role="alert">
                        {leaveError}
                    </p>
                )}
            </div>
        </section>
    );
}

