import type { MatchState, ReconnectingMatch, ReconnectReturns, Seat } from "./state";

const START_COUNTDOWN_MS = 5_000;
const RECONNECT_WINDOW_MS = 30_000;
const MAX_RETURNS = 3;
const SEATS = [1, 2] as const;

type MatchEvent =
    | { type: "guest_joined"; now: number }
    | { type: "countdown_elapsed"; now: number }
    | { type: "player_left"; seat: Seat };

export function advanceMatch(match: MatchState, event: MatchEvent): MatchState {
    switch (event.type) {
        case "guest_joined":
            if (match.phase !== "waiting") return match;

            return {
                phase: "starting",
                startsAt: event.now + START_COUNTDOWN_MS,
            };

        case "countdown_elapsed":
            if (match.phase !== "starting" || event.now < match.startsAt) {
                return match;
            }

            return { phase: "active", startedAt: event.now };

        case "player_left": {
            if (match.phase === "closed") return match;

            const phase = match.phase === "reconnecting"
                ? match.resume.phase
                : match.phase;

            return event.seat === 1 || phase === "active"
                ? { phase: "closed" }
                : { phase: "waiting" };
        }
    }
}

export function hasReconnectExpired(match: MatchState, now: number): boolean {
    return match.phase === "reconnecting" &&
        match.deadlines.some((deadline) => deadline !== null && now >= deadline);
}

export function updateMatchPresence(
    match: MatchState,
    returns: ReconnectReturns,
    onlineSeats: ReadonlySet<Seat>,
    now: number,
): { match: MatchState; returns: ReconnectReturns } {
    if (match.phase === "waiting" || match.phase === "closed") {
        return { match, returns };
    }

    if (hasReconnectExpired(match, now)) {
        return { match: { phase: "closed" }, returns };
    }

    if (match.phase !== "reconnecting" && onlineSeats.size === 2) {
        return { match, returns };
    }

    const paused: ReconnectingMatch = match.phase === "reconnecting"
        ? { ...match, deadlines: [...match.deadlines] }
        : {
            phase: "reconnecting",
            resume: match.phase === "starting"
                ? {
                    phase: "starting",
                    remainingMs: Math.max(0, match.startsAt - now),
                }
                : { phase: "active", startedAt: match.startedAt },
            deadlines: [null, null],
        };

    const nextReturns: ReconnectReturns = [...returns];

    for (const seat of SEATS) {
        const index = seat === 1 ? 0 : 1;
        const deadline = paused.deadlines[index];

        if (onlineSeats.has(seat)) {
            if (deadline !== null) {
                paused.deadlines[index] = null;
                nextReturns[index] += 1;
            }
        } else if (deadline === null) {
            if (nextReturns[index] >= MAX_RETURNS) {
                return { match: { phase: "closed" }, returns: nextReturns };
            }

            paused.deadlines[index] = now + RECONNECT_WINDOW_MS;
        }
    }

    if (onlineSeats.size < 2) {
        return { match: paused, returns: nextReturns };
    }

    const resumed: MatchState = paused.resume.phase === "starting"
        ? { phase: "starting", startsAt: now + paused.resume.remainingMs }
        : { phase: "active", startedAt: paused.resume.startedAt };

    return { match: resumed, returns: nextReturns };
}

