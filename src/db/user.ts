import { User } from "../../models/user";

export async function findUserById(
    db: D1Database,
    userId: string,
): Promise<User | null> {
    const row = await db.prepare(`
        SELECT id, created_at, username
        FROM users
        WHERE id = ?
    `)
        .bind(userId)
        .first<{
            id: string;
            created_at: number;
            username: string | null;
        }>();

    if (row === null) return null;

    return new User(row.id, row.created_at, row.username);
}

export async function setInitialUsername(
    db: D1Database,
    userId: string,
    username: string,
): Promise<boolean> {
    const result = await db.prepare(`
        UPDATE users
        SET username = ?
        WHERE id = ?
          AND username IS NULL
          AND NOT EXISTS (
              SELECT 1 FROM users WHERE username = ? COLLATE NOCASE
          )
    `)
        .bind(username, userId, username)
        .run();

    return result.meta.changes === 1;
}