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

