import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ command, isPreview }) => {
  if (isPreview) {
    return {
      appType: "custom",
      build: { outDir: ".output/public" },
      plugins: [{
        name: "preview-nitro-worker",
        async configurePreviewServer(server) {
          const entry = resolve(server.config.root, ".output/server/index.mjs");
          const { default: worker } = await import(pathToFileURL(entry).href);
          const { NodeRequest, sendNodeResponse } = await import("srvx/node");
          // Let Vite serve the public assets before forwarding application routes.
          return () => {
            server.middlewares.use(async (req, res, next) => {
              try {
                const request = new NodeRequest({ req, res });
                // Nitro adds runtime properties (including ip) to a native Request.
                const response = await worker.fetch(request._request ?? request, {}, {
                  waitUntil(task: Promise<unknown>) {
                    task.catch(console.error);
                  },
                });
                res.setHeaders(response.headers);
                if (response.headers.get("content-type")?.startsWith("text/html")) {
                  res.setHeader("content-encoding", "identity");
                }
                res.writeHead(response.status, response.statusText);
                await sendNodeResponse(res, response);
              } catch (error) {
                next(error);
              }
            });
          };
        },
      }],
    };
  }
  return {
    plugins: [
      tsconfigPaths(),
      tailwindcss(),
      tanstackStart(),
      react(),
      ...(command === "build" ? [nitro({ preset: process.env.VERCEL === "1" ? "vercel" : "cloudflare-module" })] : []),
    ],
  };
});
