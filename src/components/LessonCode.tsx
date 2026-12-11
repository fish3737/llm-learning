import { useLayoutEffect, useRef, useState } from "react";
import { sitePath } from "../paths";
import { Code2, Copy } from "lucide-react";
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

export type CodeScope = "fragment" | "section" | "file";

function CopyCode({ code }: { code: string }) {
  const [label, setLabel] = useState("复制代码");
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setLabel("已复制");
    } catch {
      setLabel("请选中代码复制");
    }
  }
  return <button type="button" className="copy-code" onClick={copy} aria-live="polite">
    <Copy size={14} aria-hidden="true"/>{label}
  </button>;
}

export function LessonCode({ course, step, lineStarts = [], endLine, emphasis, scope = "fragment", onScopeChange, editable, onStep }: {
  course: Course;
  step: Step;
  lineStarts?: string[];
  endLine?: string;
  emphasis?: string[];
  scope?: CodeScope;
  onScopeChange?: (scope: CodeScope) => void;
  editable: boolean;
  onStep: (id: string) => void;
}) {
  const excerpt = scope === "fragment" && !onScopeChange;
  const chapterEnd = scope === "section" && !onScopeChange;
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
  const start = scope === "file" ? 1 : sectionStart;
  const end = scope === "file" ? lines.length : sectionEnd;

  let rows = lines.slice(start - 1, end).map((line, i) => ({ number: start + i, line }));
  let indent = 0;
  if (scope === "fragment" && matches.length) {
    if (endLine) {
      const last = rows.find(({number, line}) => number >= focus && line.trimStart().startsWith(endLine));
      if (last) rows = rows.filter(({number}) => number >= focus && number <= last.number);
    } else {
      rows = rows.filter(({ number, line }) => line.trim() &&
        (excerpt ? matches.includes(number) : Math.abs(number - focus) <= 1));
    }
    indent = Math.min(...rows.filter(({line}) => line.trim()).map(({ line }) => line.length - line.trimStart().length));
  }

  useLayoutEffect(() => {
    const el = scroll.current;
    const current = el?.querySelector<HTMLElement>(".trace-code-line");
    if (!el || !current) return;
    if (current.offsetTop < el.scrollTop || current.offsetTop + current.offsetHeight > el.scrollTop + el.clientHeight)
      el.scrollTop = Math.max(0, current.offsetTop - el.clientHeight / 3);
  }, [focus, scope, step.id]);

  if (excerpt && !matches.length) return null;

  return (
    <figure className={"lesson-code" + (onScopeChange ? "" : " standalone-code") + (chapterEnd ? " section-code" : "")}
      aria-labelledby={chapterEnd ? "section-code-title" : undefined}>
      <figcaption className="code-heading">
        {chapterEnd
          ? <h3 id="section-code-title"><Code2 size={16} aria-hidden="true"/>本节完整代码</h3>
          : <span><Code2 size={16} aria-hidden="true"/>{filename}</span>}
        <div className="author-tools">
          {onScopeChange && <select aria-label="代码范围" value={example && scope === "section" ? "file" : scope} onChange={event => onScopeChange(event.target.value as CodeScope)}>
            <option value="fragment">当前步骤</option>
            {!example && <option value="section">本节代码</option>}
            <option value="file">{example ? "完整示例" : "完整文件"}</option>
          </select>}
          {chapterEnd && example && <a className="copy-code" href={sitePath("/downloads/multi_head_attention.py")} download>下载示例</a>}
          {chapterEnd && <CopyCode code={sectionCode} key={step.id}/>}
          {editable && <CourseEditor target={example ? "multi-head-code" : "code"} title="编辑代码"
            hint="图中的数值来自配套示例的计算记录。修改运算后，需重新生成图示数据。"
            fields={[[example || scope === "file" ? "code" : step.id, example ? filename : scope === "file" ? "完整 Python 文件" : step.title, example || scope === "file" ? sourceCode : sectionCode]]}/>}
        </div>
      </figcaption>
      <div className="code-scroll" ref={scroll} tabIndex={0} aria-label="Python 代码">
        {rows.map(({ number, line }) => {
          const inSection = number >= sectionStart && number <= sectionEnd;
          const target = scope === "file" && !inSection
            ? course.steps.find(s => number >= s.start && number <= s.end)
            : undefined;
          return <div key={number}
            className={"code-line" + (inSection ? " code-active" : "") + (!excerpt && number === focus ? " trace-code-line" : "")}
            onClick={target ? () => onStep(target.id) : undefined}>
            <small>{number}</small><code><Syntax line={line.slice(indent) || " "} emphasis={scope === "fragment" ? emphasis : undefined}/></code>
          </div>;
        })}
      </div>
    </figure>
  );
}
