import { useRef } from "react";
import { useProfile } from "../hooks/useProfile";
import type { Profile } from "../hooks/useProfile";
import "./ProfilePage.css";

function ProfileView({ profile }: { profile: Profile }) {
    const avatarDialog = useRef<HTMLDialogElement>(null);
    const initials = profile.username?.slice(0, 2).toUpperCase() ?? "?";

    return (
        <>
            <header className="profile-heading">
                <button
                    className="profile-avatar-trigger"
                    type="button"
                    aria-label="View your avatars"
                    aria-haspopup="dialog"
                    onClick={() => avatarDialog.current?.showModal()}
                >
                    {profile.equippedAvatar ? (
                        <img src={profile.equippedAvatar.imageUrl} alt="" />
                    ) : (
                        <span aria-hidden="true">{initials}</span>
                    )}
                </button>

                <h1>{profile.username ? `@${profile.username}` : "Your profile"}</h1>
            </header>

            <dialog ref={avatarDialog} aria-labelledby="profile-avatars-title">
                <h2 id="profile-avatars-title">Your avatars</h2>

                {profile.unlockedAvatars.length === 0 ? (
                    <p>No avatars unlocked yet.</p>
                ) : (
                    <ul className="profile-avatar-grid">
                        {profile.unlockedAvatars.map((avatar) => (
                            <li key={avatar.id}>
                                <img src={avatar.imageUrl} alt="" />
                                <span>{avatar.label}</span>
                                {avatar.id === profile.equippedAvatar?.id && (
                                    <strong>Equipped</strong>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                <form method="dialog">
                    <button type="submit">Close</button>
                </form>
            </dialog>
        </>
    );
}

export function ProfilePage() {
    const { profile, loading, loadError } = useProfile();

    return (
        <main className="profile-page">
            <div className="profile-content">
                <a className="profile-back" href="/">Back to home</a>

                {loading && <p role="status">Loading profile…</p>}
                {loadError && <p className="profile-error" role="alert">{loadError}</p>}
                {profile && <ProfileView profile={profile} />}
            </div>
        </main>
    );
}

