import "./LoginPage.css";
import logo from "../../../docs/logo.png";
import { BackgroundEffect } from "../effects/BackgroundEffect";

export function LoginPage() {
    return (
        <main className="login-page">
            <BackgroundEffect effectId="forge-sky"/>
            <section className="login-panel" aria-labelledby="login-title">
                <img className="login-logo" src={logo} alt="Laneforge" />

                <h1 id="login-title" className="login-title">
                    Sign in to play
                </h1>

                <p className="login-description">
                    Sign in to challenge a friend and keep track of your matches.
                </p>

                <a className="login-google-link" href="/api/auth/google">
                    Continue with Google
                </a>
            </section>
        </main>
    );
}

