import { useLayoutEffect, useRef } from "react";
import { Code2 } from "lucide-react";
import { CourseEditor } from "./CourseEditor";
import type { Course, Step } from "./TeachingCourse";

function Syntax({ line, emphasis }: { line: string; emphasis?: string[] }) {
  const focus = emphasis?.find(part => part && line.includes(part));
  if (focus) {
    const at = line.indexOf(focus);
    return <><Syntax line={line.slice(0, at)}/><mark><Syntax line={focus}/></mark><Syntax line={line.slice(at + focus.length)}/></>;
  }
  const chunks = line.split(
    /(#.*$|\b(?:class|def|return|self|if|assert|import|from|with|torch|nn|super)\b|"(?:[^"\\]|\\.)*"|\b\d+(?:\.\d+)?\b)/g,
  );
  return (
    <>
      {chunks.map((part, i) => (
        <span
          key={i}
          className={
            i % 2 === 0
              ? ""
              : part.startsWith("#")
                ? "comment"
                : part.startsWith('"')
                  ? "str"
                  : "key"
          }
        >
          {part}
        </span>
      ))}
    </>
  );
}

export function LessonCode({ variant, course, step, lineStarts = [], endLine, emphasis, editable }: {
  variant: "step" | "excerpt" | "section";
  course: Course;
  step: Step;
  lineStarts?: string[];
  endLine?: string;
  emphasis?: string[];
  editable: boolean;
}) {
  const currentStep = variant === "step";
  const chapterEnd = variant === "section";
  const scroll = useRef<HTMLDivElement>(null);
  const example = step.id === "heads" ? course.attentionWalk : undefined;
  const filename = example ? "multi_head_attention.py" : "tiny_transformer.py";
  const sourceCode = example ? example.code : course.code;
  const lines = sourceCode.trimEnd().split("\n");
  const sectionStart = example ? 1 : step.start;
  const sectionEnd = example ? lines.length : step.end;
  const section = lines.slice(sectionStart - 1, sectionEnd);
  const sectionCode = section.join("\n");
  const matches = section.flatMap((line, i) =>
    lineStarts.some(start => start && line.trimStart().startsWith(start)) ? [sectionStart + i] : []
  );
  const focus = matches[0];
  let rows = section.map((line, i) => ({ number: sectionStart + i, line }));
  let indent = 0;
  if (!chapterEnd && focus !== undefined) {
    const last = endLine && rows.find(({ number, line }) => number >= focus && line.trimStart().startsWith(endLine));
    if (last) {
      rows = rows.filter(({ number }) => number >= focus && number <= last.number);
    } else {
      rows = rows.filter(({ number, line }) => line.trim() &&
        (currentStep ? Math.abs(number - focus) <= 1 : matches.includes(number)));
    }
    indent = Math.min(...rows.filter(({line}) => line.trim()).map(({ line }) => line.length - line.trimStart().length));
  }

  useLayoutEffect(() => {
    const el = scroll.current;
    const current = el?.querySelector<HTMLElement>(".trace-code-line");
    if (!el || !current) return;
    if (current.offsetTop < el.scrollTop || current.offsetTop + current.offsetHeight > el.scrollTop + el.clientHeight)
      el.scrollTop = Math.max(0, current.offsetTop - el.clientHeight / 3);
  }, [focus, step.id]);

  if (!chapterEnd && focus === undefined) return null;

  return (
    <figure className={"lesson-code" + (currentStep ? "" : " standalone-code") + (chapterEnd ? " section-code" : "")}
      aria-labelledby={chapterEnd ? "section-code-title" : undefined}>
      <figcaption className="code-heading">
        {chapterEnd
          ? <h3 id="section-code-title"><Code2 size={16} aria-hidden="true"/>本节完整代码</h3>
          : <span><Code2 size={16} aria-hidden="true"/>{filename}</span>}
        {(currentStep || editable) && <div className="author-tools">
          {currentStep && <small>当前步骤</small>}
          {editable && <CourseEditor target={example ? "multi-head-code" : "code"} title="编辑代码"
            hint="图中的数值来自配套示例的计算记录。修改运算后，需重新生成图示数据。"
            fields={[[example ? "code" : step.id, example ? filename : step.title, example ? sourceCode : sectionCode]]}/>}
        </div>}
      </figcaption>
      <div className="code-scroll" ref={scroll} tabIndex={0} aria-label="Python 代码">
        {rows.map(({ number, line }) => (
          <div key={number} className={"code-line code-active" + (currentStep && number === focus ? " trace-code-line" : "")}>
            <small>{number}</small><code><Syntax line={line.slice(indent) || " "} emphasis={emphasis}/></code>
          </div>
        ))}
      </div>
    </figure>
  );
}
