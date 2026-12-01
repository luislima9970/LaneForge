import type { MatchState } from "./state";

const START_COUNTDOWN_MS = 5_000;

export type MatchEvent =
    | { type: "guest_joined"; now: number }
    | { type: "countdown_elapsed"; now: number }
    | { type: "host_closed_lobby" };

export function advanceMatch(state: MatchState, event: MatchEvent): MatchState {
    switch (event.type) {
        case "guest_joined":
            if (state.phase !== "waiting") return state;

            return {
                phase: "starting",
                startsAt: event.now + START_COUNTDOWN_MS,
            };

        case "countdown_elapsed":
            if (state.phase !== "starting" || event.now < state.startsAt) {
                return state;
            }

            return {
                phase: "active",
                startedAt: state.startsAt,
            };

        case "host_closed_lobby":
            if (state.phase !== "waiting") return state;

            return { phase: "closed" };
    }
}

