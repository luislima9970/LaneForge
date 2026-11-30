-- Migration number: 0003 	 2026-11-30T10:10:35.401Z
CREATE TABLE avatars (
    id TEXT PRIMARY KEY NOT NULL,
    label TEXT NOT NULL,
    image_url TEXT NOT NULL
);

CREATE TABLE user_avatars (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    avatar_id TEXT NOT NULL REFERENCES avatars(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, avatar_id)
);

