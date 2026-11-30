import { useEffect, useRef } from "react";
import type { Animation } from "./animation";
import { getEffectAssetUrls } from "./effectAssets";

export function BackgroundEffect({ effectId }: { effectId: string }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context) return;

        const controller = new AbortController();
        const { sheetUrl, animationUrl } = getEffectAssetUrls(effectId);
        let animationRequest = 0;

        async function start(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D) {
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

            const [width, height] = animation.meta.pixelfx.frameSize;
            let duration = 0;

            const frames = animation.frames.map(({ frame, duration: frameDuration }) => {
                duration += frameDuration;
                return { ...frame, endsAt: duration };
            });

            if (duration <= 0) return;

            canvas.width = width;
            canvas.height = height;
            context.imageSmoothingEnabled = false;

            let startedAt: number | undefined;
            let lastFrameIndex = -1;

            function draw(now: number) {
                startedAt ??= now;

                const playhead = (now - startedAt) % duration;
                const frameIndex = frames.findIndex((frame) => playhead < frame.endsAt);
                const frame = frames[frameIndex];

                if (frame && frameIndex !== lastFrameIndex) {
                    context.clearRect(0, 0, width, height);
                    context.drawImage(
                        sheet,
                        frame.x, frame.y, frame.w, frame.h,
                        0, 0, width, height,
                    );
                    lastFrameIndex = frameIndex;
                }

                animationRequest = requestAnimationFrame(draw);
            }

            animationRequest = requestAnimationFrame(draw);
        }

        void start(canvas, context).catch((error: unknown) => {
            if (!controller.signal.aborted) {
                console.error(`Could not play background effect "${effectId}"`, error);
            }
        });

        return () => {
            controller.abort();
            cancelAnimationFrame(animationRequest);
        };
    }, [effectId]);

    return (
        <div
            aria-hidden="true"
            style={{
                position: "fixed",
                inset: 0,
                zIndex: -1,
                pointerEvents: "none",
                background: "#10101c",
            }}
        >
            <canvas
                ref={canvasRef}
                style={{
                    display: "block",
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: "center",
                    imageRendering: "pixelated",
                }}
            />
        </div>
    );
}

