import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { DECK_MAX_SIZE } from "../../models/deck";
import { CardDragDrop, DraggableCard } from "./components/cards/CardDragDrop";
import { CardFace } from "./components/cards/CardFace";
import { DeckGrid } from "./components/decks/DeckGrid";
import "./index.css";
import { BackgroundEffect } from "./effects/BackgroundEffect";

const TEST_CARD = {
    id: "forge-apprentice",
    name: "Forge Apprentice",
    imageUrl: "/cards/forge-apprentice.svg",
};

function DeckDragDemo() {
    const [placedSlot, setPlacedSlot] = useState<number | null>(null);

    return (
        <main>
            <BackgroundEffect effectId="forge-sky" />
            <CardDragDrop
                renderPreview={(sourceId) =>
                    sourceId === TEST_CARD.id ? <CardFace {...TEST_CARD} /> : null
                }
                onCardDrop={(sourceId, targetId) => {
                    if (placedSlot !== null || sourceId !== TEST_CARD.id) return false;

                    const match = /^deck-slot-([1-9]\d*)$/.exec(targetId);
                    if (!match) return false;

                    const slot = Number(match[1]);
                    if (slot > DECK_MAX_SIZE) return false;

                    setPlacedSlot(slot);
                    return true;
                }}
            >
                <h2>Collection</h2>

                {placedSlot === null ? (
                    <DraggableCard id={TEST_CARD.id}>
                        <CardFace {...TEST_CARD} />
                    </DraggableCard>
                ) : (
                    <p>Card placed in slot {placedSlot}.</p>
                )}

                <h2>Deck</h2>
                <DeckGrid
                    slots={placedSlot === null ? {} : { [placedSlot]: TEST_CARD }}
                    onRemove={() => setPlacedSlot(null)}
                />
            </CardDragDrop>

            <button type="button" disabled={placedSlot === null} onClick={() => setPlacedSlot(null)}>
                Reset
            </button>
        </main>
    );
}

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <DeckDragDemo />
    </StrictMode>,
);

