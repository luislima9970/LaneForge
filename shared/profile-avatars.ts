export const profileAvatars = [
    { id: "ember-forge", label: "Ember Forge", url: "/avatars/ember-forge.svg" },
    { id: "moonlit-keep", label: "Moonlit Keep", url: "/avatars/moonlit-keep.svg" },
    { id: "verdant-ruins", label: "Verdant Ruins", url: "/avatars/verdant-ruins.svg" },
    { id: "starfall-arena", label: "Starfall Arena", url: "/avatars/starfall-arena.svg" },
] as const;

export type AvatarId = (typeof profileAvatars)[number]["id"];

export const DEFAULT_AVATAR_ID: AvatarId = "ember-forge";

export function isAvatarId(value: unknown): value is AvatarId {
    return profileAvatars.some((avatar) => avatar.id === value);
}

export function getAvatarById(value: string) {
    return profileAvatars.find((avatar) => avatar.id === value)
        ?? profileAvatars.find((avatar) => avatar.id === DEFAULT_AVATAR_ID)!;
}

export function resolveAvatarId(storedKey: string | null): AvatarId {
    return isAvatarId(storedKey) ? storedKey : DEFAULT_AVATAR_ID;
}
