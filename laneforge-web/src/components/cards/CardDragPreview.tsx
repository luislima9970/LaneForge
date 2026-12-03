import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

export function CardDragPreview({ children }: { children: ReactNode }) {
    const anchorRef = useRef<HTMLDivElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const anchor = anchorRef.current;
        const card = cardRef.current;

        if (!anchor || !card) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        let previous = anchor.getBoundingClientRect();
        let previousTime = performance.now();
        let offsetX = 0;
        let offsetY = 0;
        let tilt = 0;
        let frameId: number;

        const update = (now: number) => {
            const rect = anchor.getBoundingClientRect();
            const elapsed = Math.max(1, now - previousTime);
            const dx = rect.left - previous.left;
            const dy = rect.top - previous.top;

            const catchUp = Math.exp(-elapsed / 45);
            offsetX = Math.max(-18, Math.min(18, (offsetX - dx) * catchUp));
            offsetY = Math.max(-18, Math.min(18, (offsetY - dy) * catchUp));

            const targetTilt = Math.max(-14, Math.min(14, (dx / elapsed) * 18));
            tilt += (targetTilt - tilt) * (1 - Math.exp(-elapsed / 85));

            card.style.transform =
                `translate3d(${offsetX}px, ${offsetY}px, 0) rotate(${tilt}deg)`;

            previous = rect;
            previousTime = now;
            frameId = requestAnimationFrame(update);
        };

        frameId = requestAnimationFrame(update);

        return () => {
            cancelAnimationFrame(frameId);
            card.style.transform = "";
        };
    }, []);

    return (
        <div ref={anchorRef} style={{ pointerEvents: "none" }}>
            <div ref={cardRef} style={{ willChange: "transform" }}>
                {children}
            </div>
        </div>
    );
}

