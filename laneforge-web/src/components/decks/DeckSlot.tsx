import { useDroppable } from "@dnd-kit/react";
import type { ReactNode } from "react";
import "./DeckSlot.css";

type DeckSlotProps = {
    number: number;
    children?: ReactNode;
    onRemove?: () => void;
};

const X_PIXELS: ReadonlyArray<readonly [number, number]> = [
    [0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6],
    [6, 0], [5, 1], [4, 2], [2, 4], [1, 5], [0, 6],
];

function PixelX() {
    return (
        <svg
            viewBox="0 0 7 7"
            shapeRendering="crispEdges"
            aria-hidden="true"
            focusable="false"
        >
            {X_PIXELS.map(([x, y]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
            ))}
        </svg>
    );
}

export function DeckSlot({ number, children, onRemove }: DeckSlotProps) {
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
            ) : (
                <>
                    {children}
                    {onRemove && (
                        <button
                            type="button"
                            className="deck-slot__remove"
                            aria-label={`Remove card from slot ${number}`}
                            onClick={onRemove}
                        >
                            <PixelX />
                        </button>
                    )}
                </>
            )}
        </li>
    );
}

