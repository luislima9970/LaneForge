import { useProfile } from "../hooks/useProfile";
import "./ProfilePage.css";

export function ProfilePage() {
    const { profile, loading, loadError } = useProfile();

    return (
        <main className="profile-page">
            <div className="profile-content">
                <a className="profile-back" href="/">Back to home</a>

                <header className="profile-heading">
                    <h1>Profile settings</h1>
                    {profile?.username && <p>@{profile.username}</p>}
                </header>

                {loading && <p role="status">Loading profile…</p>}
                {loadError && <p className="profile-error" role="alert">{loadError}</p>}

                {profile && (
                    <div className="profile-images">
                        <section className="profile-card" aria-labelledby="profile-avatar-title">
                            <h2 id="profile-avatar-title">Avatar</h2>
                            <div className="profile-preview profile-preview--avatar">
                                <span>Avatar preview</span>
                            </div>
                        </section>

                        <section className="profile-card" aria-labelledby="profile-banner-title">
                            <h2 id="profile-banner-title">Banner</h2>
                            <div className="profile-preview profile-preview--banner">
                                <span>Banner preview</span>
                            </div>
                        </section>
                    </div>
                )}
            </div>
        </main>
    );
}

