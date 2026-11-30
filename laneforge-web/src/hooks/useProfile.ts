import { useEffect, useRef, useState } from "react";
import type { Avatar } from "../../../models/avatar";
import { getProfile, updateAvatar } from "../api/profile";

export type Profile = {
    userId: string;
    username: string | null;
    equippedAvatar: Avatar | null;
    unlockedAvatars: Avatar[];
};

export function useProfile() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [savingAvatar, setSavingAvatar] = useState(false);
    const [avatarError, setAvatarError] = useState("");
    const avatarRequestInProgress = useRef(false);

    useEffect(() => {
        const controller = new AbortController();

        async function loadProfile() {
            try {
                const response = await getProfile(controller.signal);

                if (response.status === 401) {
                    window.location.replace("/login");
                    return;
                }

                if (!response.ok) {
                    throw new Error("Could not load the profile.");
                }

                const user = await response.json();

                if (typeof user?.userId !== "string") {
                    throw new Error("Invalid profile response.");
                }

                setProfile({
                    userId: user.userId,
                    username: typeof user.username === "string" ? user.username : null,
                    equippedAvatar: user.equippedAvatar ?? null,
                    unlockedAvatars: Array.isArray(user.unlockedAvatars)
                        ? user.unlockedAvatars
                        : [],
                });
            } catch {
                if (!controller.signal.aborted) {
                    setLoadError("Could not load your profile. Refresh to try again.");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadProfile();
        return () => controller.abort();
    }, []);

    async function selectAvatar(avatar: Avatar): Promise<void> {
        if (
            !profile ||
            avatarRequestInProgress.current ||
            profile.equippedAvatar?.id === avatar.id
        ) {
            return;
        }

        avatarRequestInProgress.current = true;
        setSavingAvatar(true);
        setAvatarError("");

        try {
            const response = await updateAvatar(avatar.id);

            if (response.status === 401) {
                window.location.replace("/login");
                return;
            }

            if (!response.ok) {
                const result = await response.json().catch(() => null);
                setAvatarError(
                    typeof result?.error === "string"
                        ? result.error
                        : "Could not change your avatar. Try again.",
                );
                return;
            }

            setProfile((current) =>
                current ? { ...current, equippedAvatar: avatar } : current,
            );
        } catch {
            setAvatarError("Could not connect to LaneForge. Try again.");
        } finally {
            avatarRequestInProgress.current = false;
            setSavingAvatar(false);
        }
    }

    return { profile, loading, loadError, selectAvatar, savingAvatar, avatarError };
}

