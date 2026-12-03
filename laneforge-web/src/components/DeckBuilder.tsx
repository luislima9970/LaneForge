import { DECK_MAX_SIZE } from "../../../models/deck";
import { useDeck } from "../hooks/useDeck";

export function DeckBuilder() {
    const deck = useDeck();

    return (
        <section aria-labelledby="deck-builder-title">
            <h2 id="deck-builder-title">Deck builder</h2>

            {deck.loading && <p role="status">Loading your cards and forges…</p>}
            {deck.error && <p role="alert">{deck.error}</p>}

            {!deck.loading && !deck.error && (
                <>
                    <label>
                        Deck name
                        <input
                            value={deck.name}
                            onChange={(event) => deck.setName(event.target.value)}
                        />
                    </label>

                    <label>
                        Forge
                        <select
                            value={deck.forgeId}
                            onChange={(event) => deck.setForgeId(event.target.value)}
                        >
                            <option value="">Choose a forge</option>
                            {deck.forges.map((forge) => (
                                <option key={forge.id} value={forge.id}>
                                    {forge.name} · {forge.hp} HP
                                </option>
                            ))}
                        </select>
                    </label>

                    {deck.forges.length === 0 && <p>No forges available yet.</p>}

                    <h3>Selected cards</h3>
                    <p role="status">
                        {deck.selectedCards.length} / {DECK_MAX_SIZE} cards
                    </p>

                    <ol>
                        {deck.selectedCards.map((card, index) => (
                            <li key={`${card.id}-${index}`}>
                                {card.name}{" "}
                                <button
                                    type="button"
                                    onClick={() => deck.removeCard(index)}
                                    aria-label={`Remove ${card.name} from slot ${index + 1}`}
                                >
                                    Remove
                                </button>
                            </li>
                        ))}
                    </ol>

                    <h3>Your collection</h3>
                    {deck.cards.length === 0 && <p>You have no cards yet.</p>}

                    <ul>
                        {deck.cards.map((card) => (
                            <li key={card.id}>
                                <button
                                    type="button"
                                    disabled={deck.isFull}
                                    onClick={() => deck.addCard(card)}
                                >
                                    Add {card.name} · {card.cost} cost · {card.basePower} power
                                </button>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </section>
    );
}

