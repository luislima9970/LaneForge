export type Screen = "home" | "profile";

type ScreenPair = `${Screen}->${Screen}`;

type TransitionConfig = {
    effectId: string;
    coverFrame: number;
};

export const screenTransitions: Partial<Record<ScreenPair, TransitionConfig>> = {
    "home->profile": {
        effectId: "diamond-wipe",
        coverFrame: 22,
    },
};
