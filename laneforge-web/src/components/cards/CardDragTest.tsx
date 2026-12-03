import { useState } from "react";
import { CardDragDrop, CardDropZone, DraggableCard } from "./CardDragDrop";
import { CardFace } from "./CardFace";

const TEST_CARD = {
    name: "Forge Apprentice",
    imageUrl: "/cards/forge-apprentice.svg",
};

export function CardDragTest() {
    const [placed, setPlaced] = useState(false);

    return (
        <main
            style={{
                minHeight: "100dvh",
                display: "grid",
                placeContent: "center",
                justifyItems: "center",
                gap: "1rem",
            }}
        >
            <CardDragDrop
                renderPreview={() => <CardFace {...TEST_CARD} />}
                onCardDrop={(sourceId, targetId) => {
                    if (sourceId === "test-card" && targetId === "test-slot") {
                        setPlaced(true);
                    }
                }}
            >
                <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    <div style={{ width: "10rem" }}>
                        {placed ? (
                            <span>Collection</span>
                        ) : (
                            <DraggableCard id="test-card" onClick={() => setPlaced(true)}>
                                <CardFace {...TEST_CARD} />
                            </DraggableCard>
                        )}
                    </div>

                    <CardDropZone id="test-slot" label="Deck slot" disabled={placed}>
                        <div
                            style={{
                                width: "10rem",
                                aspectRatio: "1036 / 1372",
                                display: "grid",
                                placeItems: "center",
                            }}
                        >
                            {placed ? <CardFace {...TEST_CARD} /> : <span>Drop here</span>}
                        </div>
                    </CardDropZone>
                </div>
            </CardDragDrop>

            <button type="button" disabled={!placed} onClick={() => setPlaced(false)}>
                Reset
            </button>
        </main>
    );
}

