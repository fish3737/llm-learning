// Authoring runs only on the local preview. Each save modifies one source file.
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import { assembleCourse } from "./course.mjs";

export function localAuthor(req) {
  return process.argv.includes("--dev")
    && ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress)
    && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || "")
    && !req.headers.forwarded && !req.headers["x-forwarded-for"];
}

const lessonKey = /^(title|intro|steps\.\d+\.(title|lead|formula|body|question|prompt|answer|frames\.\d+\.(label|title|description|line|endLine)))$/;
const exampleKey = /^(title|fromScratchCode|diagramSteps\.\d+\.(label|summary|tensorOrFormula|codeRange\.[01])|interviewQuestions\.\d+\.(question|keyPoints))$/;
const examples = ["gqa-kv-cache", "grpo-post-train", "agent-harness-loop"];
function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}
function conflict() { fail("这段内容已在其他页面修改。请复制当前改稿，刷新后再保存。", 409); }

export async function saveChanges(req, root, target, loadCourse) {
  if (!localAuthor(req) || req.headers.origin !== "http://" + req.headers.host)
    fail("请从本机编辑页保存。", 403);
  if (req.method !== "PATCH" || req.headers["content-type"] !== "application/json")
    fail("保存请求无效。", 405);
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) fail("本次修改过大。", 413);
    chunks.push(chunk);
  }
  let changes;
  try { changes = JSON.parse(Buffer.concat(chunks).toString()); } catch { fail("修改格式无效。"); }
  if (!Array.isArray(changes) || !changes.length) fail("没有可保存的修改。");
  const standalone = target === "multi-head-code";
  const code = target === "code" || standalone, lesson = target === "lesson";
  if (!code && !lesson && !examples.includes(target)) fail("课程不存在。", 404);
  const filename = standalone ? "transformer/multi_head_attention.py" : code ? "transformer/tiny_transformer.py" : lesson ? "transformer/lesson.json" : "examples/" + target + ".json";
  const path = join(root, "courses", filename);
  // Keep the read/compare/rename sequence synchronous to serialize saves in this process.
  const current = readFileSync(path, "utf8");
  let next;
  if (code) {
    const [{ key, before, value }] = changes;
    if (changes.length !== 1 || typeof value !== "string") fail("代码格式无效。");
    const course = standalone ? null : loadCourse();
    if (key === "code") {
      if (current !== before) conflict();
      next = value;
    } else {
      const step = course?.steps.find(s => s.id === key);
      if (!step) fail("代码段不存在。");
      const lines = current.split("\n");
      if (lines.slice(step.start - 1, step.end).join("\n") !== before) conflict();
      lines.splice(step.start - 1, step.end - step.start + 1, value);
      next = lines.join("\n");
    }
    if (course) {
      try {
        if (next.split("\n").filter(l => l.startsWith("# region ")).length !== course.steps.length ||
            next.split("\n").filter(l => l === "# endregion").length !== course.steps.length) throw Error();
        assembleCourse(course, next, course.trace, course.attentionWalk.code);
      } catch { fail("请保留每节的 # region 和 # endregion 标记及其间的代码。"); }
    }
  } else {
    const doc = JSON.parse(current);
    for (const { key, before, value } of changes) {
      if (typeof key !== "string" || typeof value !== "string" ||
          !(lesson ? lessonKey : exampleKey).test(key)) fail("字段无效。");
      const keys = key.split(".");
      const last = keys.pop();
      const parent = keys.reduce((obj, part) => obj?.[part], doc);
      if (!parent || !Object.hasOwn(parent, last)) fail("字段不存在。");
      if (String(parent[last]) !== before) conflict();
      parent[last] = key.includes(".codeRange.") ? Number(value) : value;
    }
    if (!lesson && doc.diagramSteps.some(({codeRange:[a,b]}) => !Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a)) fail("代码行号需要填写有效的起止行。");
    next = JSON.stringify(doc, null, 2) + "\n";
  }
  writeFileSync(path + ".saving", next);
  renameSync(path + ".saving", path);
}
