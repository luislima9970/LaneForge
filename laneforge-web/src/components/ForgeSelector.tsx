import type { Forge } from "../../../models/forge";

type ForgeSelectorProps = {
    forges: readonly Forge[];
    value: string;
    onChange: (forgeId: string) => void;
    disabled?: boolean;
};

export function ForgeSelector({
    forges,
    value,
    onChange,
    disabled = false,
}: ForgeSelectorProps) {
    const selectedForge = forges.find((forge) => forge.id === value);

    return (
        <div className="deck-builder__controls">
            <label>
                Forge
                <select
                    value={selectedForge?.id ?? ""}
                    onChange={(event) => onChange(event.target.value)}
                    disabled={disabled || forges.length === 0}
                >
                    <option value="" disabled>
                        {forges.length === 0 ? "No forges available" : "Choose a forge"}
                    </option>

                    {forges.map((forge) => (
                        <option key={forge.id} value={forge.id}>
                            {forge.name} · {forge.hp} HP
                        </option>
                    ))}
                </select>
            </label>

            {selectedForge && (
                <img
                    src={`/${selectedForge.artKey.replace(/^\/+/, "")}`}
                    alt={selectedForge.name}
                    width={128}
                />
            )}
        </div>
    );
}

