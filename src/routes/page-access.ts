export function getPageRedirect(
    pathname: string,
    user: { readonly isRegistrationComplete: boolean } | null,
): string | null {
    if (user === null) {
        return pathname === "/login" ? null : "/login";
    }

    if (!user.isRegistrationComplete) {
        return pathname === "/register" ? null : "/register";
    }

    if (pathname === "/login" || pathname === "/register") {
        return "/";
    }

    return null;
}

