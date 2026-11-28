export async function findSessionUserId(
    db: D1Database,
    tokenHash: string,
    now: number,
): Promise<string | null> {
    const session = await db
        .prepare(`
            SELECT user_id
            FROM sessions
            WHERE token_hash = ? AND expires_at > ?
        `)
        .bind(tokenHash, now)
        .first<{ user_id: string }>();

    return session?.user_id ?? null;
}

