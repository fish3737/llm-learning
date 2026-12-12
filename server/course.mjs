export function assembleCourse(lesson, code, trace, attentionCode) {
  const lines = code.split("\n");
  const steps = lesson.steps.map((step) => {
    const start = lines.indexOf("# region " + step.id);
    const end = lines.indexOf("# endregion", start + 1);
    if (start < 0 || end <= start + 1) throw Error("缺少代码段 " + step.id);
    return { ...step, start: start + 2, end };
  });
  const frames = Object.fromEntries(steps.map(step => [
    step.id, trace[step.id].map((frame, i) => ({ ...frame, ...step.frames?.[i] }))
  ]));
  return { ...lesson, code, steps, trace: frames, ffnData: trace.ffnData, decoder: trace.decoder, attentionWalk: { code: attentionCode, tensors: trace.multiHead } };
}

export function courseResponse(path, method, course) {
  if (!["GET", "HEAD"].includes(method)) {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  if (path === "/api/author") return Response.json({editable:false});
  if (path === "/healthz") return Response.json({ ok: true });
  if (path === "/api/courses/transformer/outline") {
    return Response.json({
      title: course.title,
      steps: course.steps.map(({ id, title }) => ({ id, title })),
    });
  }
  if (path === "/api/courses/transformer") return Response.json(course);
  const downloads = {
    "/downloads/tiny_transformer.py": course.code,
    "/downloads/multi_head_attention.py": course.attentionWalk.code,
  };
  if (Object.hasOwn(downloads, path)) {
    return new Response(downloads[path], {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": 'attachment; filename="' + path.slice("/downloads/".length) + '"',
      },
    });
  }
  return null;
}

export const pageRoutes = [
  "/",
  "/courses/transformer",
  "/examples/gqa-kv-cache",
  "/examples/grpo-post-train",
  "/examples/agent-harness-loop",
];

export const isPage = (path) => pageRoutes.includes(path.replace(/\/$/, "") || "/");
