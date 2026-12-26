import type { Deck } from "../../../../models/deck";
import "./DeckSelector.css";

const DEFAULT_DECK_ICON_URL = "../../public/ui/deck_icon.png";

type DeckSelectorProps = {
    decks: readonly Deck[];
    selectedId: string;
    selectedDeckId?: string | null;
    onSelect: (id: string) => void;
    onCreate: () => void;
    iconUrl?: string;
};

export function DeckSelector({
    decks,
    selectedId,
    selectedDeckId,
    onSelect,
    onCreate,
    iconUrl = DEFAULT_DECK_ICON_URL,
}: DeckSelectorProps) {
    return (
        <div className="deck-bar">
            <ul className="deck-bar__list" aria-label="Your decks">
                {decks.map((deck) => (
                    <li key={deck.id}>
                        <button
                            type="button"
                            className="deck-bar__tile"
                            aria-pressed={deck.id === selectedId}
                            onClick={() => onSelect(deck.id)}
                        >
                            <img
                                className="deck-bar__icon"
                                src={iconUrl}
                                alt=""
                                width={64}
                                height={64}
                            />

                            <span className="deck-bar__name">
                                {deck.name.trim() || "Untitled deck"}
                            </span>

                            {deck.id === selectedDeckId && (
                                <span className="deck-bar__active">In use</span>
                            )}
                        </button>
                    </li>
                ))}
            </ul>

            <button type="button" className="deck-bar__new" onClick={onCreate}>
                + New deck
            </button>
        </div>
    );
}

