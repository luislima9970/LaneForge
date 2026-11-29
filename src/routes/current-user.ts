import { findUserById } from "../db/user";
import { getSessionUserId } from "./auth";

export async function getCurrentUser(request: Request, env: Env) {
    const userId = await getSessionUserId(request, env);

    if (userId === null) {
        return null;
    }

    return findUserById(env.laneforge_db, userId);
}

