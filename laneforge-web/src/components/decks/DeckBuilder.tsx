import type { ReactNode } from "react";
import type { Card } from "../../../../models/card";
import { DECK_MAX_SIZE } from "../../../../models/deck";
import { CardSearch } from "../cards/CardSearch";
import type { CollectionCard } from "../cards/CardSearch";
import { CardDragDrop } from "../cards/CardDragDrop";
import { CardFace } from "../cards/CardFace";
import { DeckGrid } from "./DeckGrid";
import "./DeckBuilder.css";

type DeckBuilderProps = {
    collection: readonly Card[];
    cards: readonly { slot: number; cardId: string }[];
    onPlaceCard: (slot: number, cardId: string) => boolean;
    onRemoveCard: (slot: number) => void;
    forge?: ReactNode;
    readOnly?: boolean;
};

function toCollectionCard(card: Card): CollectionCard {
    return {
        id: card.id,
        name: card.name,
        cost: card.cost,
        basePower: card.basePower,
        imageUrl: card.id === "forge-apprentice"
            ? "/cards/forge-apprentice.svg"
            : `/${card.artKey.replace(/^\/+/, "")}`,
    };
}

export function DeckBuilder({
    collection,
    cards,
    onPlaceCard,
    onRemoveCard,
    forge,
    readOnly = false,
}: DeckBuilderProps) {
    const collectionCards = collection.map(toCollectionCard);
    const cardsById = new Map(collectionCards.map((card) => [card.id, card]));
    const slots: Partial<Record<number, CollectionCard>> = {};

    for (const { slot, cardId } of cards) {
        const card = cardsById.get(cardId);
        if (card) slots[slot] = card;
    }

    function handleCardDrop(cardId: string, targetId: string): boolean {
        const match = /^deck-slot-([1-9]\d*)$/.exec(targetId);
        if (readOnly || !match || !cardsById.has(cardId)) return false;

        const slot = Number(match[1]);
        return slot <= DECK_MAX_SIZE && onPlaceCard(slot, cardId);
    }

    return (
        <section className="deck-builder" aria-label="Deck builder">
            <div className="deck-builder__heading">
                <div>
                    <h3>Selected cards</h3>
                    <p role="status">{cards.length} / {DECK_MAX_SIZE} cards</p>
                </div>

                {forge && (
                    <aside className="deck-builder__forge" aria-label="Deck forge">
                        {forge}
                    </aside>
                )}
            </div>

            <CardDragDrop
                renderPreview={(cardId) => {
                    const card = cardsById.get(cardId);
                    return card
                        ? <CardFace name={card.name} imageUrl={card.imageUrl} />
                        : null;
                }}
                onCardDrop={handleCardDrop}
            >
                <DeckGrid
                    slots={slots}
                    onRemove={readOnly ? undefined : onRemoveCard}
                />

                {!readOnly && (
                    <CardSearch
                        cards={collectionCards}
                        usedCardIds={new Set(cards.map(({ cardId }) => cardId))}
                    />
                )}
            </CardDragDrop>
        </section>
    );
}

    