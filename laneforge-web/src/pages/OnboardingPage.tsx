import { useState } from "react";
import type { FormEvent } from "react";
import "./LoginPage.css";
import "./OnboardingPage.css";
import logo from "../../../docs/logo.png";
import { BackgroundEffect } from "../effects/BackgroundEffect";

export function OnboardingPage() {
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (saving) return;

        const formData = new FormData(event.currentTarget);

        setError("");
        setSaving(true);

        try {
            const response = await fetch("/api/onboarding/username", {
                method: "POST",
                body: formData,
            });

            if (response.status === 401) {
                window.location.replace("/login");
                return;
            }

            if (response.ok) {
                window.location.replace("/");
                return;
            }

            const body = await response.json().catch(() => null);

            setError(
                typeof body?.error === "string"
                    ? body.error
                    : "Could not save your username. Please try again.",
            );
        } catch {
            setError("Could not connect to Laneforge. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <main className="login-page">
                <BackgroundEffect effectId="forge-sky"/>
            <section className="login-panel" aria-labelledby="onboarding-title">
                <img className="login-logo" src={logo} alt="Laneforge" />

                <h1 id="onboarding-title" className="login-title">
                    Choose your username
                </h1>

                <p id="username-hint" className="login-description">
                    Use 3–20 letters, numbers, or underscores.
                </p>

                <form className="register-form" onSubmit={handleSubmit}>
                    <label htmlFor="username">Username</label>
                    <input
                        id="username"
                        name="username"
                        type="text"
                        autoComplete="username"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        disabled={saving}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? "username-hint username-error" : "username-hint"}
                    />

                    {error && (
                        <p id="username-error" className="register-error" role="alert">
                            {error}
                        </p>
                    )}

                    <button className="login-google-link" type="submit" disabled={saving}>
                        {saving ? "Saving…" : "Save username"}
                    </button>
                </form>
            </section>
        </main>
    );
}

