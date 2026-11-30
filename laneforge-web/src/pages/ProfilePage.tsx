import { useRef } from "react";
import { useProfile } from "../hooks/useProfile";
import type { Profile } from "../hooks/useProfile";
import { BackgroundEffect } from "../effects/BackgroundEffect";
import "./ProfilePage.css";

type ProfileViewProps = {
    profile: Profile;
} & Pick<ReturnType<typeof useProfile>, "selectAvatar" | "savingAvatar" | "avatarError">;

function ProfileView({
    profile,
    selectAvatar,
    savingAvatar,
    avatarError,
}: ProfileViewProps) {
    const avatarDialog = useRef<HTMLDialogElement>(null);
    const initials = profile.username?.slice(0, 2).toUpperCase() ?? "?";

    return (
        <>
            <header className="profile-heading">
                <button
                    className="profile-avatar-trigger"
                    type="button"
                    aria-label="Choose your avatar"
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
                        {profile.unlockedAvatars.map((avatar) => {
                            const equipped = avatar.id === profile.equippedAvatar?.id;

                            return (
                                <li key={avatar.id}>
                                    <button
                                        type="button"
                                        aria-pressed={equipped}
                                        disabled={savingAvatar || equipped}
                                        onClick={() => void selectAvatar(avatar)}
                                    >
                                        <img src={avatar.imageUrl} alt="" />
                                        <span>{avatar.label}</span>
                                        {equipped && <strong>Equipped</strong>}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}

                {savingAvatar && <p role="status">Saving avatar…</p>}
                {avatarError && <p className="profile-error" role="alert">{avatarError}</p>}

                <form method="dialog">
                    <button type="submit">Close</button>
                </form>
            </dialog>
        </>
    );
}

export function ProfilePage() {
    const { profile, loading, loadError, selectAvatar, savingAvatar, avatarError } =
        useProfile();

    return (
        <main className="profile-page" style={{ isolation: "isolate" }}>
            <BackgroundEffect effectId="shooting-stars"/>
            <div className="profile-content">
                <a className="profile-back" href="/">Back to home</a>

                {loading && <p role="status">Loading profile…</p>}
                {loadError && <p className="profile-error" role="alert">{loadError}</p>}

                {profile && (
                    <ProfileView
                        profile={profile}
                        selectAvatar={selectAvatar}
                        savingAvatar={savingAvatar}
                        avatarError={avatarError}
                    />
                )}
            </div>
        </main>
    );
}

