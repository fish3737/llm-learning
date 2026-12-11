import { readFileSync } from "node:fs";
import { assembleCourse } from "./course.mjs";

const folder = new URL("../courses/transformer/", import.meta.url);

export function loadCourse() {
  const read = (filename) => readFileSync(new URL(filename, folder), "utf8");
  return assembleCourse(
    JSON.parse(read("lesson.json")),
    read("tiny_transformer.py"),
    JSON.parse(read("trace.json")),
    read("multi_head_attention.py"),
  );
}
