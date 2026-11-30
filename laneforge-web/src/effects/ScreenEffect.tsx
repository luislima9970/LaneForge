import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { getEffectAssetUrls } from "./effectAssets";

type SpriteFrame = {
    frame: { x: number; y: number; w: number; h: number };
    duration: number;
};

type Animation = {
    frames: SpriteFrame[];
    meta: {
        pixelfx: {
            frameSize: [number, number];
        };
    };
};

type ScreenEffectProps = {
    effectId: string;
    x: number;
    y: number;
    width: number;
    onDone: () => void;
};

export function ScreenEffect({ effectId, x, y, width, onDone }: ScreenEffectProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");

        if (!canvas || !context) {
            onDone();
            return;
        }

        const controller = new AbortController();
        const { sheetUrl, animationUrl } = getEffectAssetUrls(effectId);
        let animationRequest = 0;

        async function play(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D) {
            const sheet = new Image();
            sheet.src = sheetUrl;

            const [response] = await Promise.all([
                fetch(animationUrl, { signal: controller.signal }),
                sheet.decode(),
            ]);

            if (!response.ok) {
                throw new Error(`Animation request failed with ${response.status}`);
            }

            const animation: Animation = await response.json();

            if (controller.signal.aborted) return;

            const { frames } = animation;
            const [frameWidth, frameHeight] = animation.meta.pixelfx.frameSize;

            canvas.width = frameWidth;
            canvas.height = frameHeight;
            context.imageSmoothingEnabled = false;

            let startedAt: number | undefined;
            let frameIndex = -1;
            let frameEnd = 0;

            function draw(now: number) {
                startedAt ??= now;
                const elapsed = now - startedAt;
                const previousFrame = frameIndex;

                while (elapsed >= frameEnd) {
                    frameIndex++;
                    const nextFrame = frames[frameIndex];

                    if (!nextFrame) {
                        context.clearRect(0, 0, frameWidth, frameHeight);
                        onDone();
                        return;
                    }

                    frameEnd += nextFrame.duration;
                }

                if (frameIndex !== previousFrame) {
                    const frame = frames[frameIndex].frame;

                    context.clearRect(0, 0, frameWidth, frameHeight);
                    context.drawImage(
                        sheet,
                        frame.x, frame.y, frame.w, frame.h,
                        0, 0, frameWidth, frameHeight,
                    );
                }

                animationRequest = requestAnimationFrame(draw);
            }

            animationRequest = requestAnimationFrame(draw);
        }

        void play(canvas, context).catch((error: unknown) => {
            if (controller.signal.aborted) return;

            console.error(`Could not play effect "${effectId}"`, error);
            onDone();
        });

        return () => {
            controller.abort();
            cancelAnimationFrame(animationRequest);
        };
    }, [effectId, onDone]);

    return createPortal(
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            style={{
                position: "fixed",
                left: x,
                top: y,
                width,
                height: "auto",
                transform: "translate(-50%, -50%)",
                imageRendering: "pixelated",
                pointerEvents: "none",
                zIndex: 1000,
            }}
        />,
        document.body,
    );
}

