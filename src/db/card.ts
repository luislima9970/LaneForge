import type { Card } from "../../models/card";

export async function listOwnedCards(
    db: D1Database,
    userId: string,
): Promise<Card[]> {
    const { results } = await db
        .prepare(`
            SELECT cards.id,
                   cards.name,
                   cards.cost,
                   cards.base_power AS basePower,
                   cards.art_key AS artKey
            FROM user_cards
            JOIN cards ON cards.id = user_cards.card_id
            WHERE user_cards.user_id = ?
            ORDER BY cards.cost, cards.name, cards.id
        `)
        .bind(userId)
        .all<Card>();

    return results;
}

