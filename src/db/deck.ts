import type { Deck } from "../../models/deck";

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

