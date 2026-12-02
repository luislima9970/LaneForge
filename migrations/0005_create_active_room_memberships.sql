-- Migration number: 0005 	 2026-12-02T09:14:44.239Z
CREATE TABLE active_room_memberships (
    user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    room_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL
);

CREATE INDEX active_room_memberships_room_id_idx
    ON active_room_memberships(room_id);

