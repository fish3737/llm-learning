// Bundle the same course service and Vite assets for a single-module edge runtime.
import {
  readFile,
  readdir,
  writeFile,
  mkdir,
  copyFile,
} from "node:fs/promises";

const text = (path) => readFile(path, "utf8");
const folder = "courses/transformer/";
const lesson = await text(folder + "lesson.json");
const trace = await text(folder + "trace.json");
const code = await text(folder + "tiny_transformer.py");
const attentionCode = await text(folder + "multi_head_attention.py");
const assets = {};
for (const file of await readdir("dist/assets")) {
  if (!/\.(css|js)$/.test(file)) throw Error("未知资源格式：" + file);
  assets["/assets/" + file] = await text("dist/assets/" + file);
}
const worker = `
${await text("server/course.mjs")}
const course = assembleCourse(${lesson},${JSON.stringify(code)},${trace},${JSON.stringify(attentionCode)});
const assets = ${JSON.stringify(assets)};
const html = ${JSON.stringify(await text("dist/index.html"))};
export default {
  fetch(request) {
    const path = new URL(request.url).pathname;
    const response = courseResponse(path, request.method, course);
    if (response) return request.method === "HEAD" ? new Response(null, response) : response;
    if (isPage(path)) return new Response(request.method === "HEAD" ? null : html,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache"}});
    if (Object.hasOwn(assets,path)) return new Response(request.method === "HEAD" ? null : assets[path],{headers:{"Content-Type":path.endsWith(".css")?"text/css":"text/javascript","Cache-Control":"public,max-age=31536000,immutable"}});
    return new Response("页面不存在",{status:404});
  }
};`;
await mkdir("dist/server", { recursive: true });
await writeFile("dist/server/index.js", worker);
await mkdir("dist/.openai", { recursive: true });
await copyFile(".openai/hosting.json", "dist/.openai/hosting.json");
