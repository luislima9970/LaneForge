export type Seat = 1 | 2;
export type ReconnectDeadlines = [number | null, number | null];
export type ReconnectReturns = [number, number];

export type ReconnectingMatch = {
    phase: "reconnecting";
    resume:
        | { phase: "starting"; remainingMs: number }
        | { phase: "active"; startedAt: number };
    deadlines: ReconnectDeadlines;
};

export type MatchState =
    | { phase: "waiting" }
    | { phase: "starting"; startsAt: number }
    | { phase: "active"; startedAt: number }
    | ReconnectingMatch
    | { phase: "closed" };

