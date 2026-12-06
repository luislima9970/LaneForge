import { useEffect, useState } from "react";
import type { Card } from "../../../models/card";
import { DECK_MAX_SIZE } from "../../../models/deck";
import type { Deck } from "../../../models/deck";
import type { Forge } from "../../../models/forge";

export function useDeck() {
    const [cards, setCards] = useState<Card[]>([]);
    const [forges, setForges] = useState<Forge[]>([]);
    const [decks, setDecks] = useState<Deck[]>([]);
    const [selectedId, setSelectedId] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };

        async function loadDeckOptions() {
            try {
                const [cardsResponse, forgesResponse, decksResponse] = await Promise.all([
                    fetch("/api/me/cards", options),
                    fetch("/api/forges", options),
                    fetch("/api/me/decks", options),
                ]);

                if (!cardsResponse.ok || !forgesResponse.ok || !decksResponse.ok) {
                    throw new Error("Could not load the deck builder.");
                }

                const [collection, catalog, saved]: [
                    { cards: Card[] },
                    { forges: Forge[] },
                    { decks: Deck[] },
                ] = await Promise.all([
                    cardsResponse.json(),
                    forgesResponse.json(),
                    decksResponse.json(),
                ]);

                if (controller.signal.aborted) return;

                setCards(collection.cards);
                setForges(catalog.forges);
                setDecks(saved.decks);
                setSelectedId(saved.decks[0]?.id ?? "");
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

    const selectedDeck = decks.find((deck) => deck.id === selectedId);

    function createDeck() {
        const deck: Deck = {
            id: crypto.randomUUID(),
            name: "",
            forgeId: "",
            cards: [],
        };

        setDecks((current) => [...current, deck]);
        setSelectedId(deck.id);
    }

    function updateSelectedDeck(update: (deck: Deck) => Deck) {
        setDecks((current) =>
            current.map((deck) => deck.id === selectedId ? update(deck) : deck),
        );
    }

    function setName(name: string) {
        updateSelectedDeck((deck) => ({ ...deck, name }));
    }

    function setForge(forgeId: string) {
        updateSelectedDeck((deck) => ({ ...deck, forgeId }));
    }

    function placeCard(slot: number, cardId: string): boolean {
        if (
            !selectedDeck ||
            !Number.isInteger(slot) ||
            slot < 1 ||
            slot > DECK_MAX_SIZE ||
            !cards.some((card) => card.id === cardId) ||
            selectedDeck.cards.some((entry) => entry.cardId === cardId)
        ) {
            return false;
        }

        updateSelectedDeck((deck) => {
            if (deck.cards.some((entry) => entry.cardId === cardId)) return deck;

            return {
                ...deck,
                cards: [
                    ...deck.cards.filter((entry) => entry.slot !== slot),
                    { slot, cardId },
                ].sort((a, b) => a.slot - b.slot),
            };
        });

        return true;
    }

    function removeCard(slot: number) {
        updateSelectedDeck((deck) => ({
            ...deck,
            cards: deck.cards.filter((entry) => entry.slot !== slot),
        }));
    }

    return {
        cards,
        forges,
        decks,
        selectedDeck,
        selectedId,
        selectDeck: setSelectedId,
        createDeck,
        setName,
        setForge,
        placeCard,
        removeCard,
        loading,
        error,
    };
}

