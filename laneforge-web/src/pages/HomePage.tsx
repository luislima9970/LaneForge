import { useState } from "react";
import "./LoginPage.css";
import "./HomePage.css";

type HomePageProps = {
    onRoomCreated: (roomId: string) => void;
    transitioning: boolean;
};

export function HomePage({ onRoomCreated, transitioning }: HomePageProps) {
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState("");

    async function createRoom() {
        if (creating || transitioning) return;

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
            setError("Could not connect to Laneforge. Please try again.");
        } finally {
            setCreating(false);
        }
    }

    return (
        <main className="login-page">
            <section className="login-panel" aria-labelledby="home-title">
                <h1 id="home-title" className="login-title">Laneforge</h1>

                <p className="login-description">
                    Create a room, then share its link with a friend.
                </p>

                <button
                    className="login-google-link home-create-room"
                    type="button"
                    onClick={createRoom}
                    disabled={creating || transitioning}
                >
                    {creating ? "Creating room…" : "Create room"}
                </button>

                {error && <p className="home-error" role="alert">{error}</p>}
            </section>
        </main>
    );
}

