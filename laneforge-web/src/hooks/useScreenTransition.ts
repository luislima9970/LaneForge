import { useCallback, useEffect, useState } from "react";
import { screenTransitions } from "../effects/screenTransitions";
import type { Screen, TransitionConfig } from "../effects/screenTransitions";

type PendingTransition = TransitionConfig & {
    destination: string;
};

function getScreen(pathname: string): Screen | undefined {
    if (pathname === "/") return "home";
    if (pathname === "/profile") return "profile";
    if (/^\/rooms\/[a-zA-Z0-9-]+$/.test(pathname)) return "room";
}

export function useScreenTransitions() {
    const [pathname, setPathname] = useState(() => window.location.pathname);
    const [pending, setPending] = useState<PendingTransition | null>(null);

    useEffect(() => {
        function syncPath() {
            setPending(null);
            setPathname(window.location.pathname);
        }

        window.addEventListener("popstate", syncPath);
        return () => window.removeEventListener("popstate", syncPath);
    }, []);

    const commitNavigation = useCallback((destination: string) => {
        window.history.pushState(null, "", destination);
        setPathname(destination);
    }, []);

    function navigate(destination: string) {
        if (destination === pathname || pending) return;

        const from = getScreen(pathname);
        const to = getScreen(destination);
        const config = from && to ? screenTransitions[`${from}->${to}`] : undefined;

        if (config) {
            setPending({ ...config, destination });
        } else {
            commitNavigation(destination);
        }
    }

    const onCovered = useCallback(() => {
        if (pending) commitNavigation(pending.destination);
    }, [commitNavigation, pending]);

    const onDone = useCallback(() => setPending(null), []);

    const transition = pending
        ? {
            effectId: pending.effectId,
            coverFrame: pending.coverFrame,
            onCovered,
            onDone,
        }
        : null;

    return { pathname, transition, navigate };
}

