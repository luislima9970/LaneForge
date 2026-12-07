import { useEffect, useRef, useState } from "react";
import type { Card } from "../../../models/card";
import { DECK_MAX_SIZE } from "../../../models/deck";
import type { Deck } from "../../../models/deck";
import type { Forge } from "../../../models/forge";

export function useDeck() {
    const [cards, setCards] = useState<Card[]>([]);
    const [forges, setForges] = useState<Forge[]>([]);
    const [decks, setDecks] = useState<Deck[]>([]);
    const [draftIds, setDraftIds] = useState<ReadonlySet<string>>(new Set());
    const [selectedId, setSelectedId] = useState("");
    const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [saving, setSaving] = useState(false);
    const [selecting, setSelecting] = useState(false);
    const writePending = useRef(false);

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };

        async function loadDeckOptions() {
            try {
                const [cardsResponse, forgesResponse, decksResponse, profileResponse] =
                    await Promise.all([
                        fetch("/api/me/cards", options),
                        fetch("/api/forges", options),
                        fetch("/api/me/decks", options),
                        fetch("/api/me", options),
                    ]);

                if (
                    !cardsResponse.ok ||
                    !forgesResponse.ok ||
                    !decksResponse.ok ||
                    !profileResponse.ok
                ) {
                    throw new Error("Could not load the deck builder.");
                }

                const [collection, catalog, saved, profile]: [
                    { cards: Card[] },
                    { forges: Forge[] },
                    { decks: Deck[] },
                    { selectedDeckId: string | null },
                ] = await Promise.all([
                    cardsResponse.json(),
                    forgesResponse.json(),
                    decksResponse.json(),
                    profileResponse.json(),
                ]);

                if (controller.signal.aborted) return;

                const savedSelection =
                    saved.decks.find((deck) => deck.id === profile.selectedDeckId)?.id ?? null;

                setCards(collection.cards);
                setForges(catalog.forges);
                setDecks(saved.decks);
                setSelectedDeckId(savedSelection);
                setSelectedId(savedSelection ?? saved.decks[0]?.id ?? "");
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
    const isDraft = draftIds.has(selectedId);

    function selectDeck(id: string) {
        setActionError("");
        setSelectedId(id);
    }

    function createDeck() {
        const deck: Deck = {
            id: crypto.randomUUID(),
            name: "",
            forgeId: "",
            cards: [],
        };

        setDraftIds((current) => new Set(current).add(deck.id));
        setDecks((current) => [...current, deck]);
        selectDeck(deck.id);
    }

    function updateSelectedDeck(update: (deck: Deck) => Deck) {
        if (!isDraft || writePending.current) return;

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
            !isDraft ||
            writePending.current ||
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

    async function saveDeck(): Promise<boolean> {
        if (!selectedDeck || !isDraft || writePending.current) return false;

        const draft = selectedDeck;
        const name = draft.name.trim();

        if (!name || draft.cards.length !== DECK_MAX_SIZE) {
            setActionError(`Enter a name and add ${DECK_MAX_SIZE} cards.`);
            return false;
        }

        writePending.current = true;
        setSaving(true);
        setActionError("");

        try {
            const response = await fetch("/api/me/deck", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, cards: draft.cards }),
            });

            if (!response.ok) {
                const body = await response.json().catch(() => null);

                setActionError(
                    typeof body?.error === "string"
                        ? body.error
                        : `Could not save the deck (HTTP ${response.status}).`,
                );

                return false;
            }

            const { deck }: { deck: Deck } = await response.json();

            setDecks((current) =>
                current.map((entry) => entry.id === draft.id ? deck : entry),
            );
            setDraftIds((current) => {
                const next = new Set(current);
                next.delete(draft.id);
                return next;
            });
            setSelectedId((current) => current === draft.id ? deck.id : current);

            return true;
        } catch {
            setActionError("Could not save the deck.");
            return false;
        } finally {
            writePending.current = false;
            setSaving(false);
        }
    }

    async function selectDeckForPlay(deckId: string): Promise<boolean> {
        if (
            writePending.current ||
            draftIds.has(deckId) ||
            !decks.some((deck) => deck.id === deckId)
        ) {
            return false;
        }

        writePending.current = true;
        setSelecting(true);
        setActionError("");

        try {
            const response = await fetch("/api/me/selected-deck", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ deckId }),
            });

            if (!response.ok) {
                setActionError("Could not change the selected deck.");
                return false;
            }

            const saved: { selectedDeckId: string } = await response.json();
            setSelectedDeckId(saved.selectedDeckId);

            return true;
        } catch {
            setActionError("Could not change the selected deck.");
            return false;
        } finally {
            writePending.current = false;
            setSelecting(false);
        }
    }

    return {
        cards,
        forges,
        decks,
        selectedDeck,
        selectedId,
        selectedDeckId,
        isDraft,
        selectDeck,
        selectDeckForPlay,
        createDeck,
        saveDeck,
        setName,
        setForge,
        placeCard,
        removeCard,
        loading,
        error,
        actionError,
        saving,
        selecting,
    };
}

