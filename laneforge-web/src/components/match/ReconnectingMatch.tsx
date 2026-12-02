import { useEffect, useState } from "react";

type ReconnectingMatchProps = {
    deadlines: [number | null, number | null];
    onLeave: () => void | Promise<void>;
    leaving: boolean;
    leaveError: string;
};

export function ReconnectingMatch({
    deadlines,
    onLeave,
    leaving,
    leaveError,
}: ReconnectingMatchProps) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 250);
        return () => window.clearInterval(timer);
    }, []);

    const deadline = Math.min(deadlines[0] ?? Infinity, deadlines[1] ?? Infinity);
    const seconds = Number.isFinite(deadline)
        ? Math.max(0, Math.ceil((deadline - now) / 1_000))
        : null;

    return (
        <section className="waiting-match" aria-labelledby="reconnecting-match-title">
            <h1 id="reconnecting-match-title" className="waiting-match-title">
                Waiting for a player to reconnect
            </h1>

            <div className="waiting-match-footer">
                <p className="waiting-match-status" role="status">
                    Match paused
                </p>

                {seconds !== null && (
                    <p className="waiting-match-status">
                        {seconds > 0
                            ? `${seconds}s left to reconnect`
                            : "Reconnect time expired. Waiting for the server…"}
                    </p>
                )}

                <button
                    className="waiting-match-copy"
                    type="button"
                    disabled={leaving}
                    onClick={() => void onLeave()}
                >
                    {leaving ? "Leaving…" : "Leave room"}
                </button>

                {leaveError && <p role="alert">{leaveError}</p>}
            </div>
        </section>
    );
}

