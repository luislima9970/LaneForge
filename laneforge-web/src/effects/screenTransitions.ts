export type Screen = "home" | "profile" | "room";

type ScreenPair = `${Screen}->${Screen}`;

export type TransitionConfig = {
    effectId: string;
    coverFrame: number;
};

export const screenTransitions: Partial<Record<ScreenPair, TransitionConfig>> = {
    "home->room": {
        effectId: "diamond-wipe",
        coverFrame: 22,
    },
};

