import { copyFile, mkdir, writeFile } from "node:fs/promises";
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

// Give direct links and refreshes a real document at every course route.
for (const route of pageRoutes) {
  if (route === "/") continue;
  const directory = join(outDir, route.slice(1));
  await mkdir(directory, { recursive: true });
  await copyFile(join(outDir, "index.html"), join(directory, "index.html"));
}

// Publish the same read-only responses that a visitor gets from the Node service.
const course = loadCourse();
for (const route of [
  "/api/author",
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
