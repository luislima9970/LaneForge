-- Migration number: 0006 	 2026-12-03T18:13:46.583Z
CREATE TABLE forges (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    hp INTEGER NOT NULL CHECK (hp > 0),
    art_key TEXT NOT NULL
);

CREATE TABLE cards (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    cost INTEGER NOT NULL CHECK (cost >= 0),
    base_power INTEGER NOT NULL,
    art_key TEXT NOT NULL
);

CREATE TABLE decks (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    forge_id TEXT NOT NULL REFERENCES forges(id),
    name TEXT NOT NULL
);

CREATE INDEX decks_user_id_idx ON decks(user_id);

CREATE TABLE deck_cards (
    deck_id TEXT NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
    slot INTEGER NOT NULL CHECK (
        typeof(slot) = 'integer' AND slot BETWEEN 1 AND 12
    ),
    card_id TEXT NOT NULL REFERENCES cards(id),
    PRIMARY KEY (deck_id, slot)
);