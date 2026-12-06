import { useState } from "react";
import type { Card } from "../../../../models/card";
import { CardFace } from "./CardFace";
import { DraggableCard } from "./CardDragDrop";

export type CollectionCard = Pick<Card, "id" | "name" | "cost" | "basePower"> & {
    imageUrl: string;
};

type CardSearchProps = {
    cards: readonly CollectionCard[];
    usedCardIds: ReadonlySet<string>;
};

const sortCards = {
    name: (a: CollectionCard, b: CollectionCard) => a.name.localeCompare(b.name),
    cost: (a: CollectionCard, b: CollectionCard) =>
        a.cost - b.cost || a.name.localeCompare(b.name),
    power: (a: CollectionCard, b: CollectionCard) =>
        b.basePower - a.basePower || a.name.localeCompare(b.name),
};

type CardSort = keyof typeof sortCards;

export function CardSearch({ cards, usedCardIds }: CardSearchProps) {
    const [query, setQuery] = useState("");
    const [sort, setSort] = useState<CardSort>("name");
    const searchTerm = query.trim().toLowerCase();

    const visibleCards = cards
        .filter((card) => card.name.toLowerCase().includes(searchTerm))
        .sort(sortCards[sort]);

    return (
        <section aria-label="Your collection">
            <h3>Your collection</h3>

            <div className="deck-builder__controls">
                <label>
                    Search cards
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </label>

                <label>
                    Sort by
                    <select
                        value={sort}
                        onChange={(event) => setSort(event.target.value as CardSort)}
                    >
                        <option value="name">Name</option>
                        <option value="cost">Lowest cost</option>
                        <option value="power">Highest power</option>
                    </select>
                </label>
            </div>

            {visibleCards.length === 0 ? (
                <p role="status">
                    {cards.length === 0 ? "You have no cards yet." : "No cards match your search."}
                </p>
            ) : (
                <ul className="deck-builder__collection">
                    {visibleCards.map((card) => {
                        const isUsed = usedCardIds.has(card.id);

                        return (
                            <li key={card.id} data-in-deck={isUsed || undefined}>
                                <DraggableCard id={card.id} disabled={isUsed}>
                                    <CardFace name={card.name} imageUrl={card.imageUrl} />
                                    <span className="deck-builder__card-name">
                                        {card.name} · {card.cost} cost · {card.basePower} power
                                        {isUsed && " · In this deck"}
                                    </span>
                                </DraggableCard>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}

