export async function saveGoogleSignIn(
    db: D1Database,
    googleSubject: string,
    tokenHash: string,
    createdAt: number,
    expiresAt: number,
): Promise<void> {
    const newUserId = crypto.randomUUID();

    await db.batch([
        db.prepare(`
            INSERT INTO users (id, created_at)
            SELECT ?, ?
            WHERE NOT EXISTS (
                SELECT 1
                FROM auth_identities
                WHERE provider = 'google' AND provider_subject = ?
            )
        `).bind(newUserId, createdAt, googleSubject),

        db.prepare(`
            INSERT INTO auth_identities (provider, provider_subject, user_id)
            VALUES ('google', ?, ?)
            ON CONFLICT (provider, provider_subject) DO NOTHING
        `).bind(googleSubject, newUserId),

        db.prepare(`
            INSERT INTO sessions (token_hash, user_id, expires_at)
            SELECT ?, user_id, ?
            FROM auth_identities
            WHERE provider = 'google' AND provider_subject = ?
        `).bind(tokenHash, expiresAt, googleSubject),
    ]);
}

