export type ActiveRoomMembership = {
    userId: string;
    roomId: string;
    expiresAt: number;
};

export async function findActiveRoomMembership(
    db: D1Database,
    userId: string,
    now: number,
): Promise<ActiveRoomMembership | null> {
    return db
        .prepare(`
            SELECT user_id AS userId,
                   room_id AS roomId,
                   expires_at AS expiresAt
            FROM active_room_memberships
            WHERE user_id = ? AND expires_at > ?
        `)
        .bind(userId, now)
        .first<ActiveRoomMembership>();
}

export async function claimRoomMembership(
    db: D1Database,
    membership: ActiveRoomMembership,
    now: number,
): Promise<boolean> {
    if (membership.expiresAt <= now) return false;

    const result = await db
        .prepare(`
            INSERT INTO active_room_memberships (user_id, room_id, expires_at)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                room_id = excluded.room_id,
                expires_at = excluded.expires_at
            WHERE active_room_memberships.expires_at <= ?
        `)
        .bind(membership.userId, membership.roomId, membership.expiresAt, now)
        .run();

    return result.meta.changes === 1;
}

export async function releaseRoomMembership(
    db: D1Database,
    userId: string,
    roomId: string,
): Promise<void> {
    await db
        .prepare(`
            DELETE FROM active_room_memberships
            WHERE user_id = ? AND room_id = ?
        `)
        .bind(userId, roomId)
        .run();
}

export async function releaseAllRoomMemberships(
    db: D1Database,
    roomId: string,
): Promise<void> {
    await db
        .prepare(`
            DELETE FROM active_room_memberships
            WHERE room_id = ?
        `)
        .bind(roomId)
        .run();
}
