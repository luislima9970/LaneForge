import { DECK_MAX_SIZE } from "../../../../models/deck";
import { CardDropZone } from "../cards/CardDragDrop";
import { CardFace } from "../cards/CardFace";
import { DeckSlot } from "./DeckSlot";
import "./DeckGrid.css";

type DeckGridProps = {
    cards: readonly { name: string; imageUrl: string }[];
};

export function DeckGrid({ cards }: DeckGridProps) {
    return (
        <CardDropZone
            id="deck"
            label="Deck"
            className="deck-grid-drop-zone"
            disabled={cards.length >= DECK_MAX_SIZE}
        >
            <ol className="deck-grid" aria-label="Deck slots">
                {Array.from({ length: DECK_MAX_SIZE }, (_, index) => {
                    const card = cards[index];

                    return (
                        <DeckSlot key={index} number={index + 1}>
                            {card ? <CardFace {...card} /> : null}
                        </DeckSlot>
                    );
                })}
            </ol>
        </CardDropZone>
    );
}

