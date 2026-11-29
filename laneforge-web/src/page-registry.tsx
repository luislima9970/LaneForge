import type { ComponentType } from "react";
import { LoginPage } from "./pages/LoginPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { RoomTestPage } from "./pages/RoomTestPage";

const pageRegistry: ReadonlyMap<string, ComponentType> = new Map([
    ["/login", LoginPage],
    ["/room-test", RoomTestPage],
    ["/onboarding", OnboardingPage],
]);

export function renderPage(pathname: string) {
    const Page = pageRegistry.get(pathname);

    if (Page) {
        return <Page />;
    }

    return (
        <main>
            <h1>Page not found</h1>
        </main>
    );
}