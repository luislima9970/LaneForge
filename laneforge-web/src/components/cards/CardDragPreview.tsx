import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import "./CardDragDrop.css";

export function CardDragPreview({ children }: { children: ReactNode }) {
    const anchorRef = useRef<HTMLDivElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const anchor = anchorRef.current;
        const card = cardRef.current;

        if (!anchor || !card) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const effect = new KeyframeEffect(
            card,
            [{ transform: "none" }, { transform: "none" }],
            { duration: 1, fill: "both" },
        );
        const animation = new Animation(effect, document.timeline);
        animation.currentTime = 0;

        let previous = anchor.getBoundingClientRect();
        let previousTime = performance.now();
        let offsetX = 0;
        let offsetY = 0;
        let tilt = 0;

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

            const transform = `translate3d(${offsetX}px, ${offsetY}px, 0) rotate(${tilt}deg)`;
            effect.setKeyframes([{ transform }, { transform }]);

            previous = rect;
            previousTime = now;
            frameId = requestAnimationFrame(update);
        };

        let frameId = requestAnimationFrame(update);

        return () => {
            cancelAnimationFrame(frameId);
            animation.cancel();
        };
    }, []);

    return (
        <div ref={anchorRef} className="card-drag-preview">
            <div ref={cardRef} className="card-drag-preview__content">
                {children}
            </div>
        </div>
    );
}

