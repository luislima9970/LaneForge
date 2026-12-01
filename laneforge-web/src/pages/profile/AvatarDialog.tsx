import { useEffect, useRef, useState } from "react";
import type { Profile } from "../../hooks/useProfile";

type Avatar = Profile["unlockedAvatars"][number];

type Props = {
    open: boolean;
    onClose: () => void;
    profile: Profile;
    onSelect: (avatar: Avatar) => Promise<unknown> | void;
    saving: boolean;
    error?: string | null;
};

export function AvatarPickerDialog({ open, onClose, profile, onSelect, saving, error }: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    const [pickedId, setPickedId] = useState<Avatar["id"] | null>(null);
    const [closing, setClosing] = useState(false);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;

        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    useEffect(() => {
        if (!closing) return;

        // Close even if the CSS animation is missing or interrupted.
        const timeout = window.setTimeout(() => ref.current?.close(), 320);
        return () => window.clearTimeout(timeout);
    }, [closing]);

    function requestClose() {
        const dialog = ref.current;
        if (!dialog?.open || closing) return;

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            dialog.close();
            return;
        }

        setClosing(true);
    }

    const { unlockedAvatars, equippedAvatar } = profile;
    const picked = unlockedAvatars.find((avatar) => avatar.id === pickedId);
    const shown = (saving && picked) || equippedAvatar || unlockedAvatars[0];

    function choose(avatar: Avatar) {
        setPickedId(avatar.id);
        void onSelect(avatar);
    }

    return (
        <dialog
            ref={ref}
            className={`avatar-dialog dialog-slide-up${closing ? " is-closing" : ""}`}
            aria-labelledby="profile-avatars-title"
            onCancel={(event) => {
                event.preventDefault();
                requestClose();
            }}
            onAnimationEnd={(event) => {
                if (
                    closing &&
                    event.target === event.currentTarget &&
                    event.animationName === "dialog-slide-down"
                ) {
                    event.currentTarget.close();
                }
            }}
            onClose={() => {
                setClosing(false);
                onClose();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) requestClose();
            }}
        >
            <div className="avatar-dialog-body">
                <header className="avatar-dialog-header">
                    <h2 id="profile-avatars-title">Choose avatar</h2>

                    <button
                        type="button"
                        className="avatar-dialog-close"
                        aria-label="Close"
                        onClick={requestClose}
                    >
                        ✕
                    </button>
                </header>

                {shown ? (
                    <div className="avatar-layout">
                        <div className="avatar-preview" data-saving={saving}>
                            <img src={shown.imageUrl} alt="" />
                        </div>

                        <ul className="profile-avatar-grid">
                            {unlockedAvatars.map((avatar) => {
                                const equipped = avatar.id === equippedAvatar?.id;

                                return (
                                    <li key={avatar.id}>
                                        <button
                                            type="button"
                                            aria-label={avatar.label}
                                            aria-pressed={equipped}
                                            disabled={saving || equipped}
                                            onClick={() => choose(avatar)}
                                        >
                                            <img src={avatar.imageUrl} alt="" />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ) : (
                    <p className="avatar-empty">No avatars unlocked yet.</p>
                )}

                <p className="sr-only" role="status">{saving ? "Saving avatar" : ""}</p>
                {error && <p className="profile-error" role="alert">{error}</p>}
            </div>
        </dialog>
    );
}

