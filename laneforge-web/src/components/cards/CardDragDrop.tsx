import { DragDropProvider, DragOverlay, useDraggable, useDroppable } from "@dnd-kit/react";
import { useRef } from "react";
import type { ReactNode } from "react";
import { CardDragPreview } from "./CardDragPreview";
import "./CardDragDrop.css";

type CardDragDropProps = {
    children: ReactNode;
    renderPreview: (sourceId: string) => ReactNode;
    onCardDrop: (sourceId: string, targetId: string) => boolean;
};

export function CardDragDrop({
    children,
    renderPreview,
    onCardDrop,
}: CardDragDropProps) {
    const acceptedDrop = useRef(false);

    return (
        <DragDropProvider
            onDragStart={() => {
                acceptedDrop.current = false;
            }}
            onDragEnd={({ canceled, operation }) => {
                const { source, target } = operation;

                if (!canceled && source && target) {
                    acceptedDrop.current = onCardDrop(
                        String(source.id),
                        String(target.id),
                    );
                }
            }}
        >
            {children}

            <DragOverlay
                dropAnimation={async ({ element, feedbackElement, placeholder }) => {
                    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                        return;
                    }

                    const from = feedbackElement.getBoundingClientRect();
                    const origin = placeholder?.isConnected ? placeholder : element;
                    const to = origin.getBoundingClientRect();
                    const dx = to.left - from.left;
                    const dy = to.top - from.top;
                    const current = getComputedStyle(feedbackElement).transform;
                    const transform = current === "none" ? "" : ` ${current}`;

                    await new Promise<void>((resolve) => {
                        requestAnimationFrame(() => resolve());
                    });

                    if (acceptedDrop.current || !feedbackElement.isConnected) return;

                    const animation = feedbackElement.animate(
                        [
                            { transform: current },
                            { transform: `translate(${dx}px, ${dy}px)${transform}` },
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

type DraggableCardProps = {
    id: string;
    children: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
};

export function DraggableCard({
    id,
    children,
    disabled = false,
    onClick,
}: DraggableCardProps) {
    const { ref, isDragging, isDropping } = useDraggable({
        id,
        type: "card",
        disabled,
    });

    return (
        <button
            ref={ref}
            className="draggable-card"
            type="button"
            disabled={disabled}
            onClick={onClick}
            data-dragging={isDragging || isDropping || undefined}
        >
            <span className="draggable-card__content">{children}</span>
        </button>
    );
}

type CardDropZoneProps = {
    id: string;
    label: string;
    children: ReactNode;
    className?: string;
    disabled?: boolean;
};

export function CardDropZone({
    id,
    label,
    children,
    className,
    disabled = false,
}: CardDropZoneProps) {
    const { ref, isDropTarget } = useDroppable({
        id,
        accept: "card",
        disabled,
    });

    return (
        <section
            ref={ref}
            className={className}
            aria-label={label}
            data-drop-target={isDropTarget || undefined}
        >
            {children}
        </section>
    );
}

