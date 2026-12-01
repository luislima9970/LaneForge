export type Screen = "home" | "profile" | "room";

type ScreenPair = `${Screen}->${Screen}`;

export type TransitionConfig = {
    effectId: string;
    coverFrame: number;
};

export const screenTransitions: Partial<Record<ScreenPair, TransitionConfig>> = {
    "home->room": {
        effectId: "burn-reveal",
        coverFrame: 22,
    },
    "home->profile": {
        effectId: "diamond-wipe",
        coverFrame: 22,
    }
};



