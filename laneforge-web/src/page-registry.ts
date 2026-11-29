import type { ComponentType } from "react";
import { LoginPage } from "./pages/LoginPage";
import { RoomTestPage } from "./pages/RoomTestPage";

export const pageRegistry: ReadonlyMap<string, ComponentType> = new Map([
    ["/login", LoginPage],
    ["/room-test", RoomTestPage],
]);

