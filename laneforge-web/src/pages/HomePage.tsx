import { useState } from "react";
import logoUrl from "../../../docs/logo.png";
import "./HomePage.css";
import { BackgroundEffect } from "../effects/BackgroundEffect";

type HomePageProps = {
    onRoomCreated: (roomId: string) => void;
    transitioning: boolean;
};

export function HomePage({ onRoomCreated, transitioning }: HomePageProps) {
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState("");
    const busy = creating || transitioning;
    const buttonLabel = transitioning
        ? "Entering room…"
        : creating
            ? "Creating room…"
            : "Create room";

    async function createRoom() {
        if (busy) return;

        setCreating(true);
        setError("");

        try {
            const response = await fetch("/api/rooms", { method: "POST" });

            if (response.status === 401) {
                window.location.replace("/login");
                return;
            }

            const body = await response.json().catch(() => null);

            if (response.status === 403 && body?.error === "REGISTRATION_REQUIRED") {
                window.location.replace("/onboarding");
                return;
            }

            if (!response.ok) {
                setError("Could not create a room. Please try again.");
                return;
            }

            const roomId = body?.id;

            if (typeof roomId !== "string" || !/^[a-zA-Z0-9-]+$/.test(roomId)) {
                setError("The server did not return a valid room ID.");
                return;
            }

            onRoomCreated(roomId);
        } catch {
            setError("Could not connect to LaneForge. Please try again.");
        } finally {
            setCreating(false);
        }
    }

    return (
        <main className="game-home">
            <BackgroundEffect effectId="forge-sky" />
            <nav className="game-home-nav" aria-label="Game navigation">
                <a className="game-home-profile" href="/profile">
                    Profile
                </a>
            </nav>

            <section className="game-home-lobby" aria-labelledby="home-title">
                <h1 id="home-title" className="game-home-title">
                    <img src={logoUrl} alt="LaneForge" />
                </h1>

                <div className="game-home-play">
                    <p className="game-home-description">
                        Invite a friend to a private room.
                    </p>

                    <button
                        className="home-create-room"
                        type="button"
                        onClick={createRoom}
                        disabled={busy}
                    >
                        {buttonLabel}
                    </button>

                    {error && <p className="home-error" role="alert">{error}</p>}
                </div>
            </section>
        </main>
    );
}

