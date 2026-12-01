import { useState } from "react";
import type { RoomPlayers } from "../../hooks/useRoom";
import { PlayerBadge } from "../PlayerBadge";
import "./WaitingMatch.css";

const DEFAULT_HINT = "Share the invite link to bring an opponent in.";

export function WaitingMatch({ players }: { players: RoomPlayers }) {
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
                    <PlayerBadge username={host?.username} avatarUrl={host?.avatarUrl} />
                </div>

                <span className="waiting-match-vs fade-in" aria-hidden="true">VS</span>

                <div className="waiting-match-slot waiting-match-guest slide-in-right" data-side="right">
                    <PlayerBadge
                        username={guest?.username}
                        avatarUrl={guest?.avatarUrl}
                        side="right"
                        empty={guest === null}
                    />
                </div>
            </div>

            <div className="waiting-match-footer fade-in">
                <button type="button" className="waiting-match-copy" onClick={copyInviteLink}>
                    Copy invite link
                </button>
                <p className="waiting-match-status" role="status">
                    {feedback || DEFAULT_HINT}
                </p>
            </div>
        </section>
    );
}

