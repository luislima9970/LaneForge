import { createRemoteJWKSet, jwtVerify } from "jose";
import { saveGoogleSignIn } from "../db/google-sign-in";
import { findSessionUserId } from "../db/sessions";

const callbackPath = "/api/auth/google/callback";
const oauthCookie = "laneforge_oauth";
const sessionCookie = "laneforge_session";
const sessionLifetime = 7 * 24 * 60 * 60;

const googleKeys = createRemoteJWKSet(
    new URL("https://www.googleapis.com/oauth2/v3/certs"),
);

function randomToken(): string {
    return crypto.randomUUID() + crypto.randomUUID();
}

async function sha256(value: string): Promise<Uint8Array> {
    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(value),
    );

    return new Uint8Array(digest);
}

async function hashToken(token: string): Promise<string> {
    return Array.from(await sha256(token), (byte) =>
        byte.toString(16).padStart(2, "0"),
    ).join("");
}

function readCookie(request: Request, name: string): string | undefined {
    const prefix = `${name}=`;

    return request.headers.get("Cookie")
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(prefix))
        ?.slice(prefix.length);
}

function makeCookie(
    url: URL,
    name: string,
    value: string,
    path: string,
    maxAge: number,
): string {
    const secure = url.protocol === "https:" ? "; Secure" : "";

    return `${name}=${value}; Path=${path}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`;
}

export async function getSessionUserId(
    request: Request,
    env: Env,
): Promise<string | null> {
    const token = readCookie(request, sessionCookie);
    if (!token) return null;

    return findSessionUserId(
        env.laneforge_db,
        await hashToken(token),
        Date.now(),
    );
}

export async function startGoogleSignIn(url: URL, env: Env): Promise<Response> {
    const state = randomToken();
    const verifier = randomToken();
    const digest = await sha256(verifier);
    const challenge = btoa(String.fromCharCode(...digest))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/, "");

    const googleUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");

    googleUrl.search = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        redirect_uri: env.GOOGLE_REDIRECT_URI,
        response_type: "code",
        scope: "openid",
        state,
        code_challenge: challenge,
        code_challenge_method: "S256",
    }).toString();

    return new Response(null, {
        status: 302,
        headers: {
            Location: googleUrl.toString(),
            "Set-Cookie": makeCookie(
                url, oauthCookie, `${state}.${verifier}`, callbackPath, 600,
            ),
            "Cache-Control": "no-store",
        },
    });
}

export async function finishGoogleSignIn(
    request: Request,
    url: URL,
    env: Env,
): Promise<Response> {
    const [savedState, verifier] =
        readCookie(request, oauthCookie)?.split(".") ?? [];
    const code = url.searchParams.get("code");

    if (!code || !savedState || !verifier || url.searchParams.get("state") !== savedState) {
        return new Response("Sign-in expired or was cancelled. Please try again.", {
            status: 400,
        });
    }

    let googleSubject: string;

    try {
        const response = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            body: new URLSearchParams({
                code,
                client_id: env.GOOGLE_CLIENT_ID,
                client_secret: env.GOOGLE_CLIENT_SECRET,
                redirect_uri: env.GOOGLE_REDIRECT_URI,
                grant_type: "authorization_code",
                code_verifier: verifier,
            }),
        });

        if (!response.ok) throw new Error("Google token exchange failed");

        const tokens = await response.json<{ id_token?: string }>();
        if (!tokens.id_token) throw new Error("Missing Google ID token");

        const { payload } = await jwtVerify(tokens.id_token, googleKeys, {
            algorithms: ["RS256"],
            issuer: ["https://accounts.google.com", "accounts.google.com"],
            audience: env.GOOGLE_CLIENT_ID,
            requiredClaims: ["sub", "exp"],
        });

        if (!payload.sub) throw new Error("Missing Google subject");
        googleSubject = payload.sub;
    } catch {
        return new Response("Google sign-in failed. Please try again.", {
            status: 502,
        });
    }

    const token = randomToken();
    const now = Date.now();

    await saveGoogleSignIn(
        env.laneforge_db,
        googleSubject,
        await hashToken(token),
        now,
        now + sessionLifetime * 1000,
    );

    const headers = new Headers({
        Location: "/",
        "Cache-Control": "no-store",
    });

    headers.append("Set-Cookie", makeCookie(url, oauthCookie, "", callbackPath, 0));
    headers.append("Set-Cookie", makeCookie(url, sessionCookie, token, "/", sessionLifetime));

    return new Response(null, { status: 302, headers });
}

export async function handleAuthRequest(
    request: Request,
    env: Env,
): Promise<Response | undefined> {
    if (request.method !== "GET") return undefined;

    const url = new URL(request.url);

    switch (url.pathname) {
        case "/api/auth/google":
            return startGoogleSignIn(url, env);

        case callbackPath:
            return finishGoogleSignIn(request, url, env);

        case "/api/me": {
            const userId = await getSessionUserId(request, env);

            return Response.json(
                userId ? { userId } : { error: "Sign in required" },
                {
                    status: userId ? 200 : 401,
                    headers: { "Cache-Control": "no-store" },
                },
            );
        }

        default:
            return undefined;
    }
}
