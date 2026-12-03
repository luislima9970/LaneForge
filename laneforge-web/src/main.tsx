import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CardFace } from "./components/cards/CardFace";
import "./index.css";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center" }}>
            <CardFace
                name="Forge Apprentice"
                imageUrl="/cards/forge-apprentice.svg"
            />
        </main>
    </StrictMode>,
);