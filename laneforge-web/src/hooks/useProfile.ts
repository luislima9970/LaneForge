import { useEffect, useState } from "react";

export type ProfileImageKind = "avatar" | "banner";

type Profile = {
    userId: string;
    username: string | null;
};

export function useProfile() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [imageVersions, setImageVersions] = useState<
        Partial<Record<ProfileImageKind, number>>
    >({});

    useEffect(() => {
        const controller = new AbortController();

        async function loadProfile() {
            try {
                const response = await fetch("/api/me", {
                    signal: controller.signal,
                });

                if (response.status === 401) {
                    window.location.replace("/login");
                    return;
                }

                if (!response.ok) {
                    throw new Error("Could not load your profile.");
                }

                const user = await response.json();

                if (typeof user?.userId !== "string") {
                    throw new Error("Could not load your profile.");
                }

                setProfile({
                    userId: user.userId,
                    username: typeof user.username === "string" ? user.username : null,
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

    function getImageUrl(kind: ProfileImageKind): string | null {
        if (profile === null) return null;

        const path = `/api/users/${encodeURIComponent(profile.userId)}/profile-images/${kind}`;
        const version = imageVersions[kind];

        return version === undefined ? path : `${path}?v=${version}`;
    }

    async function uploadImage(kind: ProfileImageKind, file: File): Promise<boolean> {
        const body = new FormData();
        body.set("image", file);

        const response = await fetch(`/api/me/profile-images/${kind}`, {
            method: "PUT",
            body,
        });

        if (response.status === 401) {
            window.location.replace("/login");
            return false;
        }

        if (!response.ok) {
            const result = await response.json().catch(() => null);
            throw new Error(
                typeof result?.error === "string"
                    ? result.error
                    : `Could not save your ${kind}. Try again.`,
            );
        }

        setImageVersions((versions) => ({
            ...versions,
            [kind]: (versions[kind] ?? 0) + 1,
        }));

        return true;
    }

    return {
        profile,
        loading,
        loadError,
        avatarUrl: getImageUrl("avatar"),
        bannerUrl: getImageUrl("banner"),
        uploadImage,
    };
}

