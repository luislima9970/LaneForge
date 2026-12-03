import type { Forge } from "../../models/forge";

export async function listForges(db: D1Database): Promise<Forge[]> {
    const { results } = await db
        .prepare(`
            SELECT id, name, hp, art_key AS artKey
            FROM forges
            ORDER BY name, id
        `)
        .all<Forge>();

    return results;
}

