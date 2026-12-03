import type { ReactNode } from "react";
import "./DeckSlot.css";

type DeckSlotProps = {
    number: number;
    children?: ReactNode;
};

export function DeckSlot({ number, children }: DeckSlotProps) {
    const isEmpty = children == null;

    return (
        <li
            className="deck-slot"
            data-empty={isEmpty || undefined}
            aria-label={`Slot ${number}${isEmpty ? ", empty" : ""}`}
        >
            {isEmpty ? (
                <span className="deck-slot__number" aria-hidden="true">
                    {number}
                </span>
            ) : children}
        </li>
    );
}

