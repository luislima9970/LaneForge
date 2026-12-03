import { DragDropProvider, DragOverlay, useDraggable, useDroppable } from "@dnd-kit/react";
import { useRef } from "react";
import type { ReactNode } from "react";
import { CardDragPreview } from "./CardDragPreview";

type CardDragDropProps = {
    children: ReactNode;
    renderPreview: (sourceId: string) => ReactNode;
    onCardDrop: (sourceId: string, targetId: string) => void;
};

export function CardDragDrop({
    children,
    renderPreview,
    onCardDrop,
}: CardDragDropProps) {
    const didDrop = useRef(false);

    return (
        <DragDropProvider
            onDragStart={() => {
                didDrop.current = false;
            }}
            onDragEnd={({ canceled, operation }) => {
                const { source, target } = operation;

                if (!canceled && source && target) {
                    didDrop.current = true;
                    onCardDrop(String(source.id), String(target.id));
                }
            }}
        >
            {children}

            <DragOverlay
                dropAnimation={async ({ element, feedbackElement }) => {
                    if (
                        didDrop.current ||
                        !element.isConnected ||
                        window.matchMedia("(prefers-reduced-motion: reduce)").matches
                    ) {
                        return;
                    }

                    const from = feedbackElement.getBoundingClientRect();
                    const to = element.getBoundingClientRect();
                    const dx = to.left - from.left;
                    const dy = to.top - from.top;

                    const current = getComputedStyle(feedbackElement).transform;
                    const transform = current === "none" ? "" : current;

                    const animation = feedbackElement.animate(
                        [
                            { transform: current },
                            { transform: `translate(${dx}px, ${dy}px) ${transform}` },
                        ],
                        {
                            duration: 300,
                            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                            fill: "forwards",
                        },
                    );

                    await animation.finished.catch(() => undefined);
                }}
            >
                {(source) => (
                    <CardDragPreview>
                        {renderPreview(String(source.id))}
                    </CardDragPreview>
                )}
            </DragOverlay>
        </DragDropProvider>
    );
}

