-- Migration number: 0002 	 2026-11-28T23:01:02.064Z
CREATE TABLE auth_identities (
    provider TEXT NOT NULL,
    provider_subject TEXT NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (provider, provider_subject)
);