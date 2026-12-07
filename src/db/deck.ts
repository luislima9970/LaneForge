import { DECK_MAX_SIZE } from "../../models/deck";
import type { Deck } from "../../models/deck";

const MAX_DECKS_PER_USER = 10;

type DeckRow = {
    id: string;
    name: string;
    forgeId: string;
    slot: number | null;
    cardId: string | null;
};

export async function listUserDecks(
    db: D1Database,
    userId: string,
): Promise<Deck[]> {
    const { results } = await db
        .prepare(`
            SELECT decks.id,
                   decks.name,
                   decks.forge_id AS forgeId,
                   deck_cards.slot,
                   deck_cards.card_id AS cardId
            FROM decks
            LEFT JOIN deck_cards ON deck_cards.deck_id = decks.id
            WHERE decks.user_id = ?
            ORDER BY decks.name, decks.id, deck_cards.slot
        `)
        .bind(userId)
        .all<DeckRow>();

    const decks = new Map<string, Deck>();

    for (const row of results) {
        let deck = decks.get(row.id);

        if (!deck) {
            deck = {
                id: row.id,
                name: row.name,
                forgeId: row.forgeId,
                cards: [],
            };
            decks.set(row.id, deck);
        }

        if (row.slot !== null && row.cardId !== null) {
            deck.cards.push({ slot: row.slot, cardId: row.cardId });
        }
    }

    return [...decks.values()];
}

export async function createUserDeck(
    db: D1Database,
    userId: string,
    deck: Deck,
): Promise<Deck> {
    const name = deck.name.trim();

    if (!name) {
        throw new Error("Give your deck a name.");
    }

    if (deck.cards.length !== DECK_MAX_SIZE) {
        throw new Error(`A deck must contain exactly ${DECK_MAX_SIZE} cards.`);
    }

    const slots = new Set<number>();
    const cardIds = new Set<string>();

    for (const { slot, cardId } of deck.cards) {
        if (!Number.isInteger(slot) || slot < 1 || slot > DECK_MAX_SIZE || slots.has(slot)) {
            throw new Error("Use each deck slot exactly once.");
        }

        if (cardIds.has(cardId)) {
            throw new Error("A card can only appear once in a deck.");
        }

        slots.add(slot);
        cardIds.add(cardId);
    }

    const row = await db
        .prepare("SELECT COUNT(*) AS count FROM decks WHERE user_id = ?")
        .bind(userId)
        .first<{ count: number }>();

    if (row && row.count >= MAX_DECKS_PER_USER) {
        throw new Error(`You can have up to ${MAX_DECKS_PER_USER} decks.`);
    }

    const cards = [...deck.cards].sort((a, b) => a.slot - b.slot);

    await db
        .prepare(`
            INSERT INTO deck_creation (id, user_id, name, forge_id, cards_json)
            VALUES (?, ?, ?, ?, ?)
        `)
        .bind(deck.id, userId, name, deck.forgeId, JSON.stringify(cards))
        .run();

    return { ...deck, name, cards };
}

export async function setUserSelectedDeck(
    db: D1Database,
    userId: string,
    deckId: string | null,
): Promise<boolean> {
    const result = await db
        .prepare(`
            UPDATE users
            SET selected_deck_id = ?
            WHERE id = ?
              AND (
                  ? IS NULL OR EXISTS (
                      SELECT 1
                      FROM decks
                      WHERE id = ? AND user_id = users.id
                  )
              )
        `)
        .bind(deckId, userId, deckId, deckId)
        .run();

    return result.meta.changes === 1;
}

