export type SpriteFrame = {
    frame: {
        x: number;
        y: number;
        w: number;
        h: number;
    };
    duration: number;
};

export type Animation = {
    frames: SpriteFrame[];
    meta: {
        pixelfx: {
            frameSize: [number, number];
        };
    };
};

