export function getProfile(signal: AbortSignal): Promise<Response> {
    return fetch("/api/me", { signal });
}

export function updateAvatar(avatarId: string): Promise<Response> {
    return fetch("/api/me/avatar", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarId }),
    });
}

