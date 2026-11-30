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

INSERT INTO avatars (id, label, image_url) VALUES
    ('forge-anvil-forest', 'Forge Anvil · Forest', '/avatars/forge-anvil-forest.svg'),
    ('forge-anvil-midnight', 'Forge Anvil · Midnight', '/avatars/forge-anvil-midnight.svg'),
    ('forge-anvil-plum', 'Forge Anvil · Plum', '/avatars/forge-anvil-plum.svg'),
    ('forge-anvil-burgundy', 'Forge Anvil · Burgundy', '/avatars/forge-anvil-burgundy.svg'),
    ('forge-anvil-teal', 'Forge Anvil · Teal', '/avatars/forge-anvil-teal.svg'),
    ('forge-anvil-slate', 'Forge Anvil · Slate', '/avatars/forge-anvil-slate.svg');

CREATE TRIGGER grant_starter_avatars
AFTER INSERT ON users
BEGIN
    INSERT INTO user_avatars (user_id, avatar_id)
    SELECT NEW.id, id
    FROM avatars
    WHERE id IN (
        'forge-anvil-forest',
        'forge-anvil-midnight',
        'forge-anvil-plum',
        'forge-anvil-burgundy',
        'forge-anvil-teal',
        'forge-anvil-slate'
    );

    UPDATE users
    SET avatar_key = 'forge-anvil-forest'
    WHERE id = NEW.id AND avatar_key IS NULL;
END;
