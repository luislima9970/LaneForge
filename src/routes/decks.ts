import type { Deck, DeckCard } from "../../models/deck";
import { createUserDeck, setUserSelectedDeck } from "../db/deck";
import { listForges } from "../db/forge";
import { rejectCrossOriginRequest } from "./csrf";

const headers = { "Cache-Control": "no-store" };

function isDeckCard(card: unknown): card is DeckCard {
    return (
        typeof card === "object" &&
        card !== null &&
        "slot" in card &&
        typeof card.slot === "number" &&
        Number.isInteger(card.slot) &&
        "cardId" in card &&
        typeof card.cardId === "string"
    );
}

export async function createDeck(
    request: Request,
    env: Env,
    userId: string,
): Promise<Response> {
    const rejected = rejectCrossOriginRequest(request);
    if (rejected) return rejected;

    const body: unknown = await request.json().catch(() => null);
    const fields = body !== null && typeof body === "object" ? body : {};
    const name = "name" in fields ? fields.name : undefined;
    const cards = "cards" in fields ? fields.cards : undefined;

    if (
        typeof name !== "string" ||
        !name.trim() ||
        !Array.isArray(cards) ||
        !cards.every(isDeckCard)
    ) {
        return Response.json({ error: "Invalid deck." }, { status: 400, headers });
    }

    const db = env.laneforge_db;
    const [forge] = await listForges(db);

    if (!forge) {
        return Response.json({ error: "No forge available." }, { status: 503, headers });
    }

    const deck: Deck = {
        id: crypto.randomUUID(),
        name: name.trim(),
        forgeId: forge.id,
        cards,
    };

    await createUserDeck(db, userId, deck);

    return Response.json({ deck }, { status: 201, headers });
}

export async function selectDeck(
    request: Request,
    env: Env,
    userId: string,
): Promise<Response> {
    const rejected = rejectCrossOriginRequest(request);
    if (rejected) return rejected;

    const body: unknown = await request.json().catch(() => null);
    const deckId =
        body !== null && typeof body === "object" && "deckId" in body
            ? body.deckId
            : undefined;

    if (typeof deckId !== "string" || !deckId.trim()) {
        return Response.json({ error: "Choose a saved deck." }, { status: 400, headers });
    }

    const selectedDeckId = deckId.trim();
    const selected = await setUserSelectedDeck(env.laneforge_db, userId, selectedDeckId);

    if (!selected) {
        return Response.json({ error: "Deck not found." }, { status: 404, headers });
    }

    return Response.json({ selectedDeckId }, { headers });
}

