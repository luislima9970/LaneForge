import type { CSSProperties } from "react";
import { DECK_MAX_SIZE } from "../../../../models/deck";
import { CardFace } from "../cards/CardFace";
import { DeckSlot } from "./DeckSlot";
import "./DeckGrid.css";

export type DeckSlots = Readonly<Partial<Record<number, {
    name: string;
    imageUrl: string;
}>>>;

type DeckGridProps = {
    slots: DeckSlots;
    onRemove?: (slot: number) => void;
};

export function DeckGrid({ slots, onRemove }: DeckGridProps) {
    const columns = Math.ceil(DECK_MAX_SIZE / 2);

    return (
        <ol
            className="deck-grid"
            style={{ "--deck-columns": columns } as CSSProperties}
            aria-label="Deck slots"
        >
            {Array.from({ length: DECK_MAX_SIZE }, (_, index) => {
                const number = index + 1;
                const card = slots[number];

                return (
                    <DeckSlot
                        key={number}
                        number={number}
                        onRemove={onRemove ? () => onRemove(number) : undefined}
                    >
                        {card ? <CardFace {...card} /> : null}
                    </DeckSlot>
                );
            })}
        </ol>
    );
}

