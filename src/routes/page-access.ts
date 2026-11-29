export function getPageRedirect(
    pathname: string,
    user: { readonly isRegistrationComplete: boolean } | null,
): string | null {
    if (user === null) {
        return pathname === "/login" ? null : "/login";
    }

    if (!user.isRegistrationComplete) {
        return pathname === "/onboarding" ? null : "/onboarding";
    }

    if (pathname === "/login" || pathname === "/onboarding") {
        return "/";
    }

    return null;
}

