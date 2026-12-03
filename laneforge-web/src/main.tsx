import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CardDragTest } from "./components/cards/CardDragTest";
import "./index.css";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <CardDragTest />
    </StrictMode>,
);

