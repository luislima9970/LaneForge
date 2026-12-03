-- Migration number: 0007 	 2026-12-03T18:13:48.099Z
CREATE TABLE user_cards (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, card_id)
);

INSERT INTO cards (id, name, cost, base_power, art_key) VALUES
    ('forge-apprentice', 'Forge Apprentice', 1, 2, 'cards/forge-apprentice.webp'),
    ('ember-scout', 'Ember Scout', 1, 2, 'cards/ember-scout.webp'),
    ('coal-runner', 'Coal Runner', 1, 1, 'cards/coal-runner.webp'),
    ('bronze-guard', 'Bronze Guard', 2, 3, 'cards/bronze-guard.webp'),
    ('kiln-keeper', 'Kiln Keeper', 2, 3, 'cards/kiln-keeper.webp'),
    ('iron-smith', 'Iron Smith', 2, 4, 'cards/iron-smith.webp'),
    ('bellows-warden', 'Bellows Warden', 3, 5, 'cards/bellows-warden.webp'),
    ('cinder-knight', 'Cinder Knight', 3, 5, 'cards/cinder-knight.webp'),
    ('steel-vanguard', 'Steel Vanguard', 4, 6, 'cards/steel-vanguard.webp'),
    ('slag-golem', 'Slag Golem', 4, 7, 'cards/slag-golem.webp'),
    ('furnace-titan', 'Furnace Titan', 5, 8, 'cards/furnace-titan.webp'),
    ('anvil-colossus', 'Anvil Colossus', 6, 10, 'cards/anvil-colossus.webp');

-- Give the starter cards to existing users.
INSERT INTO user_cards (user_id, card_id)
SELECT users.id, cards.id
FROM users
CROSS JOIN cards
WHERE cards.id IN (
    'forge-apprentice', 'ember-scout', 'coal-runner',
    'bronze-guard', 'kiln-keeper', 'iron-smith',
    'bellows-warden', 'cinder-knight', 'steel-vanguard',
    'slag-golem', 'furnace-titan', 'anvil-colossus'
);

-- Give the starter cards to each new user.
CREATE TRIGGER grant_starter_cards
AFTER INSERT ON users
BEGIN
    INSERT INTO user_cards (user_id, card_id)
    SELECT NEW.id, id
    FROM cards
    WHERE id IN (
        'forge-apprentice', 'ember-scout', 'coal-runner',
        'bronze-guard', 'kiln-keeper', 'iron-smith',
        'bellows-warden', 'cinder-knight', 'steel-vanguard',
        'slag-golem', 'furnace-titan', 'anvil-colossus'
    );
END;

