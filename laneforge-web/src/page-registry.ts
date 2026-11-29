import type { ComponentType } from "react";
import { LoginPage } from "./pages/LoginPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { RoomTestPage } from "./pages/RoomTestPage";

export const pageRegistry: ReadonlyMap<string, ComponentType> = new Map([
    ["/login", LoginPage],
    ["/room-test", RoomTestPage],
    ["/onboarding", OnboardingPage],
]);

