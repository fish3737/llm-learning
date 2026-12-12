import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { build } from "vite";
import { courseResponse, pageRoutes } from "../server/course.mjs";
import { loadCourse } from "../server/load-course.mjs";

const outDir = "dist/pages";
await build({
  mode: "pages",
  base: process.env.PAGES_BASE_PATH || "/llm-learning/",
  build: { outDir, emptyOutDir: true },
});

// Each shareable route has its own Open Graph URL in the published HTML.
const homeHtml = await readFile(join(outDir, "index.html"), "utf8");
for (const route of pageRoutes) {
  if (route === "/") continue;
  const directory = join(outDir, route.slice(1));
  await mkdir(directory, { recursive: true });
  const pageHtml = homeHtml.replace(/<meta property="og:url" content="([^"]+)">/, (_, homeUrl) => {
    const pageUrl = new URL(route.slice(1) + "/", homeUrl);
    return `<meta property="og:url" content="${pageUrl.href}">`;
  });
  await writeFile(join(directory, "index.html"), pageHtml);
}

// Publish the same read-only responses that a visitor gets from the Node service.
const course = loadCourse();
for (const route of [
  "/api/author",
  "/api/courses/transformer/outline",
  "/api/courses/transformer",
  "/downloads/tiny_transformer.py",
  "/downloads/multi_head_attention.py",
]) {
  const response = courseResponse(route, "GET", course);
  if (!response?.ok) throw new Error("Missing public resource " + route);
  const filename = route.startsWith("/api/") ? route + ".json" : route;
  const target = join(outDir, filename.slice(1));
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, new Uint8Array(await response.arrayBuffer()));
}
