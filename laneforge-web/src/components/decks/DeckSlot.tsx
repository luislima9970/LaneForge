import { useDroppable } from "@dnd-kit/react";
import type { ReactNode } from "react";
import "./DeckSlot.css";

type DeckSlotProps = {
    number: number;
    children?: ReactNode;
};

export function DeckSlot({ number, children }: DeckSlotProps) {
    const isEmpty = children == null;
    const { ref, isDropTarget } = useDroppable({
        id: `deck-slot-${number}`,
        accept: "card",
        disabled: !isEmpty,
    });

    return (
        <li
            ref={ref}
            className="deck-slot"
            data-empty={isEmpty || undefined}
            data-drop-target={isDropTarget || undefined}
            aria-label={`Slot ${number}${isEmpty ? ", empty" : ""}`}
        >
            {isEmpty ? (
                <>
                    <span className="deck-slot__number" aria-hidden="true">
                        {number}
                    </span>
                    <span className="deck-slot__plus" aria-hidden="true">
                        +
                    </span>
                </>
            ) : children}
        </li>
    );
}

