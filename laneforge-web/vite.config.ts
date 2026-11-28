import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [
        react(),
        cloudflare({
            configPath: fileURLToPath(
                new URL("../wrangler.jsonc", import.meta.url),
            ),
            persistState: {
                path: fileURLToPath(
                    new URL("../.wrangler/state", import.meta.url),
                ),
            },
        }),
    ],
});

