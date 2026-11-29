import { findUserById, updateProfileImageKey } from "../db/user";

type ProfileImageKind = "avatar" | "banner";

const maxImageBytes = 5 * 1024 * 1024;
const noStore = { "Cache-Control": "no-store" };

async function getImageFormat(file: File) {
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());

    const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

    if (pngSignature.every((byte, index) => bytes[index] === byte)) {
        return { extension: "png", contentType: "image/png" };
    }

    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return { extension: "jpg", contentType: "image/jpeg" };
    }

    if (bytes.length === 12) {
        const header = new TextDecoder().decode(bytes);

        if (header.startsWith("RIFF") && header.slice(8) === "WEBP") {
            return { extension: "webp", contentType: "image/webp" };
        }
    }

    return null;
}

export async function uploadProfileImage(
    request: Request,
    env: Env,
    userId: string,
    kind: ProfileImageKind,
): Promise<Response> {
    if (request.headers.get("Origin") !== new URL(request.url).origin) {
        return Response.json({ error: "Invalid origin" }, {
            status: 403,
            headers: noStore,
        });
    }

    const form = await request.formData().catch(() => null);
    const image = form?.get("image");

    if (!(image instanceof File) || image.size === 0) {
        return Response.json({ error: "Choose an image to upload." }, {
            status: 400,
            headers: noStore,
        });
    }

    if (image.size > maxImageBytes) {
        return Response.json({ error: "Choose an image up to 5 MB." }, {
            status: 413,
            headers: noStore,
        });
    }

    const format = await getImageFormat(image);

    if (format === null) {
        return Response.json({ error: "Use a PNG, JPEG, or WebP image." }, {
            status: 415,
            headers: noStore,
        });
    }

    const key = `users/${userId}/${kind}/${crypto.randomUUID()}.${format.extension}`;

    await env.PROFILE_IMAGES.put(key, image.stream(), {
        httpMetadata: { contentType: format.contentType },
    });

    await updateProfileImageKey(env.laneforge_db, userId, kind, key);

    return Response.json(
        { url: `/api/users/${encodeURIComponent(userId)}/profile-images/${kind}` },
        { headers: noStore },
    );
}

async function readProfileImage(
    env: Env,
    userId: string,
    kind: ProfileImageKind,
): Promise<Response> {
    const user = await findUserById(env.laneforge_db, userId);
    const key = kind === "avatar" ? user?.avatarKey : user?.bannerKey;
    const image = key ? await env.PROFILE_IMAGES.get(key) : null;

    if (image === null) {
        return new Response("Profile image not found", {
            status: 404,
            headers: noStore,
        });
    }

    const headers = new Headers(noStore);
    image.writeHttpMetadata(headers);
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(image.body, { headers });
}

export async function handleProfileImageRequest(
    request: Request,
    env: Env,
    currentUserId: string,
): Promise<Response | undefined> {
    const { pathname } = new URL(request.url);

    if (request.method === "PUT") {
        const kind = /^\/api\/me\/profile-images\/(avatar|banner)$/.exec(pathname)?.[1];

        if (kind === "avatar" || kind === "banner") {
            return uploadProfileImage(request, env, currentUserId, kind);
        }
    }

    if (request.method === "GET") {
        const match = /^\/api\/users\/([a-zA-Z0-9-]+)\/profile-images\/(avatar|banner)$/.exec(pathname);

        if (match) {
            const [, userId, kind] = match;

            if (userId && (kind === "avatar" || kind === "banner")) {
                return readProfileImage(env, userId, kind);
            }
        }
    }

    return undefined;
}
