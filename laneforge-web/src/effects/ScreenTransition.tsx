import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { Animation } from "./animation";
import { getEffectAssetUrls } from "./effectAssets";

type Props = {
    effectId: string;
    coverFrame: number;
    onCovered: () => void;
    onDone: () => void;
};

export function ScreenTransition({ effectId, coverFrame, onCovered, onDone }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");

        if (!canvas || !context || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            onCovered();
            onDone();
            return;
        }

        const controller = new AbortController();
        const { sheetUrl, animationUrl } = getEffectAssetUrls(effectId);
        let requestId = 0;
        let covered = false;

        function swapScreen() {
            if (covered) return;

            covered = true;
            onCovered();
        }

        async function play(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D) {
            const sheet = new Image();
            sheet.src = sheetUrl;

            const [response] = await Promise.all([
                fetch(animationUrl, { signal: controller.signal }),
                sheet.decode(),
            ]);

            if (!response.ok) throw new Error(`Animation request failed with ${response.status}`);

            const { frames, meta }: Animation = await response.json();
            if (controller.signal.aborted) return;

            if (!Number.isInteger(coverFrame) || coverFrame < 0 || coverFrame >= frames.length) {
                throw new Error(`Invalid cover frame ${coverFrame}`);
            }

            const [width, height] = meta.pixelfx.frameSize;
            canvas.width = width;
            canvas.height = height;

            let frameIndex = 0;
            let frameStartedAt: number | undefined;

            function draw(now: number) {
                frameStartedAt ??= now;

                while (now - frameStartedAt >= frames[frameIndex].duration) {
                    if (frameIndex === coverFrame && !covered) break;

                    frameStartedAt += frames[frameIndex].duration;
                    frameIndex++;

                    if (frameIndex === frames.length) {
                        onDone();
                        return;
                    }
                }

                const { frame } = frames[frameIndex];
                context.clearRect(0, 0, width, height);
                context.drawImage(
                    sheet,
                    frame.x, frame.y, frame.w, frame.h,
                    0, 0, width, height,
                );

                if (frameIndex === coverFrame && !covered) {
                    frameStartedAt = now;
                    swapScreen();
                }

                requestId = requestAnimationFrame(draw);
            }

            requestId = requestAnimationFrame(draw);
        }

        void play(canvas, context).catch((error: unknown) => {
            if (controller.signal.aborted) return;

            console.error(`Could not play transition "${effectId}"`, error);
            swapScreen();
            onDone();
        });

        return () => {
            controller.abort();
            cancelAnimationFrame(requestId);
        };
    }, [effectId, coverFrame, onCovered, onDone]);

    return createPortal(
        <canvas
            ref={canvasRef}
            className="screen-transition"
            aria-hidden="true"
        />,
        document.body,
    );
}

    