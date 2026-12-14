import { useState } from "react";
import type { Forge } from "../../../models/forge";
import "./ForgeSelector.css";

type ForgeSelectorProps = {
    forges: readonly Forge[];
    value: string;
    onChange: (forgeId: string) => void;
    disabled?: boolean;
};

export function ForgeSelector({ forges, value }: ForgeSelectorProps) {
    const [open, setOpen] = useState(false);

    const selectedForge = forges.find((forge) => forge.id === value);

    return (
        <div className="forge-selector">
            <button
                type="button"
                className="forge-selector__slot"
                data-empty={!selectedForge || undefined}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label={selectedForge ? `Forge: ${selectedForge.name}` : "Choose forge"}
                onClick={() => setOpen(true)}
            >
                {selectedForge ? (
                    <img
                        src={`/${selectedForge.artKey.replace(/^\/+/, "")}`}
                        alt=""
                        draggable={false}
                    />
                ) : (
                    <span>Forge</span>
                )}
            </button>

            {selectedForge && (
                <p className="forge-selector__name">{selectedForge.name}</p>
            )}

            {/* <ForgeDialog open={open} onClose={() => setOpen(false)} ... /> */}
        </div>
    );
}

