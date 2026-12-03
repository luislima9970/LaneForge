export const DECK_MAX_SIZE = 12;

export type DeckCard = {
    slot: number;
    cardId: string;
};

export type Deck = {
    id: string;
    name: string;
    forgeId: string;
    cards: DeckCard[];
};

