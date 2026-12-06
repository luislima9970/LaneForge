import type { Deck } from "../../../../models/deck";

type DeckSelectorProps = {
    decks: readonly Deck[];
    selectedId: string;
    onSelect: (id: string) => void;
    onCreate: () => void;
};

export function DeckSelector({
    decks,
    selectedId,
    onSelect,
    onCreate,
}: DeckSelectorProps) {
    return (
        <ul className="deck-selector" aria-label="Your decks">
            {decks.map((deck) => (
                <li key={deck.id}>
                    <button
                        type="button"
                        aria-pressed={deck.id === selectedId}
                        onClick={() => onSelect(deck.id)}
                    >
                        {deck.name.trim() || "Untitled deck"}
                    </button>
                </li>
            ))}

            <li>
                <button type="button" onClick={onCreate}>
                    <span aria-hidden="true">+</span> Add new deck
                </button>
            </li>
        </ul>
    );
}

