import { useId, useRef } from "react";
import type { Forge } from "../../../../models/forge";
import "./ForgeSelector.css";

type ForgeSelectorProps = {
    forges: readonly Forge[];
    value: string;
    onChange: (forgeId: string) => void;
    disabled?: boolean;
};

function forgeArtUrl(artKey: string): string {
    const key = artKey.replace(/^\/+/, "");
    return `/api/game-assets/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export function ForgeSelector({
    forges,
    value,
    onChange,
    disabled = false,
}: ForgeSelectorProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const selectedForge = forges.find((forge) => forge.id === value);

    return (
        <div className="forge-selector">
            <button
                type="button"
                className="forge-selector__slot"
                data-empty={!selectedForge || undefined}
                aria-haspopup="dialog"
                aria-label={
                    selectedForge
                        ? `Change forge: ${selectedForge.name}`
                        : undefined
                }
                disabled={disabled || forges.length === 0}
                onClick={() => dialogRef.current?.showModal()}
            >
                {selectedForge ? (
                    <img
                        src={forgeArtUrl(selectedForge.artKey)}
                        alt=""
                        draggable={false}
                    />
                ) : (
                    forges.length ? "Choose a forge" : "No forges available"
                )}
            </button>

            {selectedForge && (
                <div className="forge-selector__details">
                    <strong>{selectedForge.name}</strong>
                    <span><span aria-hidden="true">♥ </span>{selectedForge.hp} HP</span>
                </div>
            )}

            <dialog ref={dialogRef} className="avatar-dialog" aria-labelledby={titleId}>
                <div className="avatar-dialog-body">
                    <div className="avatar-dialog-header">
                        <h2 id={titleId}>Choose a forge</h2>
                        <button
                            type="button"
                            className="avatar-dialog-close"
                            aria-label="Close forge picker"
                            onClick={() => dialogRef.current?.close()}
                        >
                            ×
                        </button>
                    </div>

                    <div className="forge-picker__options">
                        {forges.map((forge) => (
                            <button
                                key={forge.id}
                                type="button"
                                className="forge-picker__option"
                                aria-pressed={forge.id === value}
                                disabled={disabled}
                                onClick={() => {
                                    onChange(forge.id);
                                    dialogRef.current?.close();
                                }}
                            >
                                <img src={forgeArtUrl(forge.artKey)} alt="" />
                                <strong>{forge.name}</strong>
                                <span><span aria-hidden="true">♥ </span>{forge.hp} HP</span>
                            </button>
                        ))}
                    </div>
                </div>
            </dialog>
        </div>
    );
}

