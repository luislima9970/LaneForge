import { useEffect, useState } from "react";
import type { Card } from "../../../models/card";
import { DECK_MAX_SIZE } from "../../../models/deck";
import type { Forge } from "../../../models/forge";

export function useDeck() {
    const [cards, setCards] = useState<Card[]>([]);
    const [forges, setForges] = useState<Forge[]>([]);
    const [name, setName] = useState("");
    const [forgeId, setForgeId] = useState("");
    const [selectedCards, setSelectedCards] = useState<Card[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };

        async function loadDeckOptions() {
            try {
                const [cardsResponse, forgesResponse] = await Promise.all([
                    fetch("/api/me/cards", options),
                    fetch("/api/forges", options),
                ]);

                if (!cardsResponse.ok || !forgesResponse.ok) {
                    throw new Error("Could not load the deck builder.");
                }

                const [collection, catalog]: [{ cards: Card[] }, { forges: Forge[] }] =
                    await Promise.all([cardsResponse.json(), forgesResponse.json()]);

                if (controller.signal.aborted) return;

                setCards(collection.cards);
                setForges(catalog.forges);
            } catch {
                if (!controller.signal.aborted) {
                    setError("Could not load the deck builder. Refresh to try again.");
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        void loadDeckOptions();

        return () => controller.abort();
    }, []);

    function addCard(card: Card) {
        setSelectedCards((current) =>
            current.length < DECK_MAX_SIZE ? [...current, card] : current,
        );
    }

    function removeCard(index: number) {
        setSelectedCards((current) =>
            current.filter((_, cardIndex) => cardIndex !== index),
        );
    }

    return {
        cards,
        forges,
        name,
        setName,
        forgeId,
        setForgeId,
        selectedCards,
        addCard,
        removeCard,
        isFull: selectedCards.length === DECK_MAX_SIZE,
        loading,
        error,
    };
}

