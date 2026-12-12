import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { localAuthor, saveChanges } from "./author.mjs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { courseResponse, isPage } from "./course.mjs";
import { loadCourse } from "./load-course.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const initialCourse = loadCourse();
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
};
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    if (path === "/api/author" && req.method === "GET") {
      res.writeHead(200, {"Content-Type":"application/json", "Cache-Control":"no-store"});
      return res.end(JSON.stringify({ editable: localAuthor(req) }));
    }
    if (path.startsWith("/api/author/")) {
      await saveChanges(req, root, path.slice("/api/author/".length), loadCourse);
      res.writeHead(204);
      return res.end();
    }
    const refresh = localAuthor(req) && (path.startsWith("/api/courses/") || path.startsWith("/downloads/"));
    const response = courseResponse(path, req.method, refresh ? loadCourse() : initialCourse);
    if (response) {
      res.writeHead(response.status, Object.fromEntries(response.headers));
      return res.end(req.method === "HEAD" ? undefined : await response.text());
    }
    if (path.startsWith("/api/") || path.startsWith("/downloads/")) {
      res.writeHead(404);
      return res.end();
    }
    if (vite) return vite.middlewares(req, res);
    const file = isPage(path)
      ? "index.html"
      : /^\/assets\/[\w.-]+$/.test(path)
        ? path.slice(1)
        : null;
    if (!file) {
      res.writeHead(404);
      return res.end();
    }
    const body = await readFile(join(root, "dist", file));
    res.writeHead(200, {
      "Content-Type":
        (types[extname(file)] || "application/octet-stream") +
        "; charset=utf-8",
      "Cache-Control":
        file === "index.html"
          ? "no-cache"
          : "public,max-age=31536000,immutable",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch (err) {
    if (err.status) {
      res.writeHead(err.status, {"Content-Type":"text/plain; charset=utf-8"});
      return res.end(err.message);
    }
    if (err.code !== "ENOENT") console.error(err.message);
    res.writeHead(err.code === "ENOENT" ? 404 : 500);
    res.end();
  }
});
const port = Number(process.env.PORT || 4173);
// Use the course server's own socket, so simultaneous local previews stay independent.
const vite = process.argv.includes("--dev")
  ? await (await import("vite")).createServer({
      server: { middlewareMode: true, port, hmr: { server } },
      appType: "spa",
    })
  : null;
server.listen(port, process.env.HOST || (vite ? "127.0.0.1" : "0.0.0.0"), () =>
  console.log("llm-learning http://localhost:" + port),
);
