import { User } from "../../models/user";
import type { Avatar } from "../../models/avatar";

export type PublicPlayer = {
    id: string;
    username: string | null;
    avatarUrl: string | null;
};

type UserRow = {
    id: string;
    created_at: number;
    username: string | null;
    avatar_key: string | null;
    banner_key: string | null;
    selected_deck_id: string | null;
};

type ProfileImageKind = "avatar" | "banner";

export async function findUserById(
    db: D1Database,
    userId: string,
): Promise<User | null> {
    const row = await db
        .prepare(`
            SELECT id, created_at, username, avatar_key, banner_key, selected_deck_id
            FROM users
            WHERE id = ?
        `)
        .bind(userId)
        .first<UserRow>();

    if (row === null) {
        return null;
    }

    return new User(
        row.id,
        row.created_at,
        row.username,
        row.avatar_key,
        row.banner_key,
        row.selected_deck_id,
    );
}

export async function setInitialUsername(
    db: D1Database,
    userId: string,
    username: string,
): Promise<boolean> {
    const result = await db
        .prepare(`
            UPDATE users
            SET username = ?
            WHERE id = ?
              AND username IS NULL
              AND NOT EXISTS (
                  SELECT 1
                  FROM users
                  WHERE username = ? COLLATE NOCASE
              )
        `)
        .bind(username, userId, username)
        .run();

    return result.meta.changes === 1;
}

export async function updateProfileImageKey(
    db: D1Database,
    userId: string,
    kind: ProfileImageKind,
    key: string,
): Promise<void> {
    const sql = kind === "avatar"
        ? "UPDATE users SET avatar_key = ? WHERE id = ?"
        : "UPDATE users SET banner_key = ? WHERE id = ?";

    const result = await db.prepare(sql).bind(key, userId).run();

    if (result.meta.changes !== 1) {
        throw new Error("Could not update the profile image.");
    }
}

export async function listUnlockedAvatars(
    db: D1Database,
    userId: string,
): Promise<Avatar[]> {
    const { results } = await db
        .prepare(`
            SELECT avatars.id, avatars.label, avatars.image_url AS imageUrl
            FROM user_avatars
            JOIN avatars ON avatars.id = user_avatars.avatar_id
            WHERE user_avatars.user_id = ?
            ORDER BY avatars.label, avatars.id
        `)
        .bind(userId)
        .all<Avatar>();

    return results;
}

export async function equipAvatar(
    db: D1Database,
    userId: string,
    avatarId: string,
): Promise<boolean> {
    const result = await db
        .prepare(`
            UPDATE users
            SET avatar_key = ?
            WHERE id = ?
              AND EXISTS (
                  SELECT 1
                  FROM user_avatars
                  WHERE user_id = users.id AND avatar_id = ?
              )
        `)
        .bind(avatarId, userId, avatarId)
        .run();

    return result.meta.changes === 1;
}

export async function findPublicPlayerById(
    db: D1Database,
    userId: string,
): Promise<PublicPlayer | null> {
    return db
        .prepare(`
            SELECT users.id,
                   users.username,
                   avatars.image_url AS avatarUrl
            FROM users
            LEFT JOIN avatars ON avatars.id = users.avatar_key
            WHERE users.id = ?
        `)
        .bind(userId)
        .first<PublicPlayer>();
}

