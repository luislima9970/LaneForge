import type { Card } from "../../../../models/card";
import type { Deck } from "../../../../models/deck";
import type { Forge } from "../../../../models/forge";
import { DeckBuilder } from "./DeckBuilder";
import { ForgeSelector } from "./ForgeSelector";
import "./DeckEditor.css";

type DeckEditorProps = {
    deck: Deck;
    collection: readonly Card[];
    forges: readonly Forge[];
    onForgeChange: (forgeId: string) => void;
    onPlaceCard: (slot: number, cardId: string) => boolean;
    onRemoveCard: (slot: number) => void;
    readOnly?: boolean;
};

export function DeckEditor({
    deck,
    collection,
    forges,
    onForgeChange,
    onPlaceCard,
    onRemoveCard,
    readOnly = false,
}: DeckEditorProps) {
    return (
        <div className="deck-editor">
            <DeckBuilder
                collection={collection}
                cards={deck.cards}
                onPlaceCard={onPlaceCard}
                onRemoveCard={onRemoveCard}
                readOnly={readOnly}
                forge={
                    <ForgeSelector
                        forges={forges}
                        value={deck.forgeId}
                        onChange={onForgeChange}
                        disabled={readOnly}
                    />
                }
            />
        </div>
    );
}

