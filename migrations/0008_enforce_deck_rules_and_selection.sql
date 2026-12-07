-- Migration number: 0008 	 2026-12-07T10:24:06.215Z
ALTER TABLE users
ADD COLUMN selected_deck_id TEXT REFERENCES decks(id) ON DELETE SET NULL;

CREATE TRIGGER users_selected_deck_before_insert
BEFORE INSERT ON users
WHEN NEW.selected_deck_id IS NOT NULL
 AND NOT EXISTS (
    SELECT 1
    FROM decks
    WHERE id = NEW.selected_deck_id AND user_id = NEW.id
 )
BEGIN
    SELECT RAISE(ABORT, 'selected_deck_not_owned');
END;

CREATE TRIGGER users_selected_deck_before_update
BEFORE UPDATE OF selected_deck_id ON users
WHEN NEW.selected_deck_id IS NOT NULL
 AND NOT EXISTS (
    SELECT 1
    FROM decks
    WHERE id = NEW.selected_deck_id AND user_id = NEW.id
 )
BEGIN
    SELECT RAISE(ABORT, 'selected_deck_not_owned');
END;

CREATE TRIGGER decks_limit_before_insert
BEFORE INSERT ON decks
WHEN (
    SELECT COUNT(*)
    FROM decks
    WHERE user_id = NEW.user_id
) >= 10
BEGIN
    SELECT RAISE(ABORT, 'deck_limit_reached');
END;

CREATE VIEW deck_creation AS
SELECT id, user_id, name, forge_id, '[]' AS cards_json
FROM decks
WHERE 0;

CREATE TRIGGER deck_creation_insert
INSTEAD OF INSERT ON deck_creation
BEGIN
    SELECT CASE
        WHEN COALESCE(json_valid(NEW.cards_json), 0) = 0
        THEN RAISE(ABORT, 'invalid_deck_cards')
    END;

    SELECT CASE
        WHEN json_type(NEW.cards_json) <> 'array'
          OR json_array_length(NEW.cards_json) <> 12
        THEN RAISE(ABORT, 'deck_requires_12_cards')
    END;

    SELECT CASE
        WHEN EXISTS (
            SELECT 1
            FROM json_each(NEW.cards_json) AS entry
            WHERE entry.type <> 'object'
        )
        THEN RAISE(ABORT, 'invalid_deck_cards')
    END;

    SELECT CASE
        WHEN EXISTS (
            SELECT 1
            FROM json_each(NEW.cards_json) AS entry
            WHERE json_type(entry.value, '$.slot') IS NOT 'integer'
               OR json_extract(entry.value, '$.slot') NOT BETWEEN 1 AND 12
               OR json_type(entry.value, '$.cardId') IS NOT 'text'
        )
        THEN RAISE(ABORT, 'invalid_deck_cards')
    END;

    SELECT CASE
        WHEN (
            SELECT COUNT(DISTINCT json_extract(value, '$.slot'))
            FROM json_each(NEW.cards_json)
        ) <> 12
        THEN RAISE(ABORT, 'duplicate_deck_slot')
    END;

    SELECT CASE
        WHEN (
            SELECT COUNT(DISTINCT json_extract(value, '$.cardId'))
            FROM json_each(NEW.cards_json)
        ) <> 12
        THEN RAISE(ABORT, 'duplicate_deck_card')
    END;

    SELECT CASE
        WHEN EXISTS (
            SELECT 1
            FROM json_each(NEW.cards_json) AS entry
            WHERE NOT EXISTS (
                SELECT 1
                FROM user_cards
                WHERE user_id = NEW.user_id
                  AND card_id = json_extract(entry.value, '$.cardId')
            )
        )
        THEN RAISE(ABORT, 'deck_contains_unowned_card')
    END;

    INSERT INTO decks (id, user_id, name, forge_id)
    VALUES (NEW.id, NEW.user_id, NEW.name, NEW.forge_id);

    INSERT INTO deck_cards (deck_id, slot, card_id)
    SELECT NEW.id,
           json_extract(value, '$.slot'),
           json_extract(value, '$.cardId')
    FROM json_each(NEW.cards_json);
END;

