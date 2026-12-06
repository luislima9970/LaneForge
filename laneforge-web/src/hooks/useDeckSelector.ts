import { useState } from "react";
import type { Deck } from "../../../models/deck";

export function useDeckSelector(decks: readonly Deck[]) {
    const [requestedId, setRequestedId] = useState("");

    const selectedDeck =
        decks.find((deck) => deck.id === requestedId) ?? decks[0];

    return {
        selectedDeck,
        selectedId: selectedDeck?.id ?? "",
        selectDeck: setRequestedId,
    };
}
