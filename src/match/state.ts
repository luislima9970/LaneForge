export type MatchState =
    | { phase: "waiting" }
    | { phase: "starting"; startsAt: number }
    | { phase: "active"; startedAt: number }
    | { phase: "closed" };

    