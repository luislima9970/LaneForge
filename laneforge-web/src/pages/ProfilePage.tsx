import { useState } from "react";
import type { FormEvent } from "react";
import { useProfile } from "../hooks/useProfile";
import type { ProfileImageKind } from "../hooks/useProfile";
import "./ProfilePage.css";

type ProfileImageFormProps = {
    kind: ProfileImageKind;
    imageUrl: string | null;
    uploadImage: (kind: ProfileImageKind, file: File) => Promise<boolean>;
};

function ProfileImageForm({
    kind,
    imageUrl,
    uploadImage,
}: ProfileImageFormProps) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState("");

    const label = kind === "avatar" ? "Avatar" : "Banner";
    const showImage = imageUrl !== null && imageUrl !== failedUrl;

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        console.log("[profile] Form submitted", { kind, saving });

        if (saving) return;

        const form = event.currentTarget;
        const file = form.querySelector<HTMLInputElement>('input[type="file"]')
            ?.files?.[0];

        setError("");
        setSaved(false);

        if (!file || file.size === 0) {
            setError(`Choose an image for your ${kind}.`);
            return;
        }

        setSaving(true);

        try {
            console.log("[profile] Calling uploadImage", { kind, bytes: file.size });

            if (await uploadImage(kind, file)) {
                form.reset();
                setSaved(true);
            }
        } catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : `Could not save your ${kind}. Try again.`,
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="profile-card" aria-labelledby={`profile-${kind}-title`}>
            <h2 id={`profile-${kind}-title`}>{label}</h2>

            <div className={`profile-preview profile-preview--${kind}`}>
                {showImage ? (
                    <img
                        key={imageUrl}
                        src={imageUrl}
                        alt={`Your current ${kind}`}
                        onError={() => setFailedUrl(imageUrl)}
                    />
                ) : (
                    <span>No {kind} set</span>
                )}
            </div>

            <form className="profile-form" onSubmit={handleSubmit}>
                <label htmlFor={`profile-${kind}-file`}>Choose {kind} image</label>
                <input
                    id={`profile-${kind}-file`}
                    name="image"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    aria-describedby="profile-image-rules"
                    required
                    disabled={saving}
                />
                <button type="submit" disabled={saving}>
                    {saving ? "Saving…" : `Save ${kind}`}
                </button>
            </form>

            {error && <p className="profile-error" role="alert">{error}</p>}
            {saved && <p className="profile-saved" role="status">{label} saved.</p>}
        </section>
    );
}

export function ProfilePage() {
    const { profile, loading, loadError, avatarUrl, bannerUrl, uploadImage } = useProfile();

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
                    <>
                        <p id="profile-image-rules" className="profile-hint">
                            PNG, JPEG, or WebP. Up to 5 MB per image.
                        </p>

                        <div className="profile-images">
                            <ProfileImageForm
                                kind="avatar"
                                imageUrl={avatarUrl}
                                uploadImage={uploadImage}
                            />
                            <ProfileImageForm
                                kind="banner"
                                imageUrl={bannerUrl}
                                uploadImage={uploadImage}
                            />
                        </div>
                    </>
                )}
            </div>
        </main>
    );
}

