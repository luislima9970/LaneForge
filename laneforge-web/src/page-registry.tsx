import type { ComponentProps, ComponentType } from "react";
import { LoginPage } from "./pages/LoginPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { RoomPage } from "./pages/RoomPage";
import { HomePage } from "./pages/HomePage";
import { ProfilePage } from "./pages/profile/ProfilePage";

const pageRegistry: ReadonlyMap<string, ComponentType> = new Map([
    ["/login", LoginPage],
    ["/onboarding", OnboardingPage],
    ["/profile", ProfilePage],
]);

export function renderPage(pathname: string, homeProps: ComponentProps<typeof HomePage>) {
    if (pathname === "/") {
        return <HomePage {...homeProps} />;
    }

    const Page = pageRegistry.get(pathname);

    if (Page) {
        return <Page />;
    }

    const roomId = /^\/rooms\/([a-zA-Z0-9-]+)$/.exec(pathname)?.[1];

    if (roomId) {
        return <RoomPage key={roomId} roomId={roomId} />;
    }

    return (
        <main>
            <h1>Page not found</h1>
        </main>
    );
}

