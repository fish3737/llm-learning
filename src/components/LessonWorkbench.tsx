import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Code2, Copy } from "lucide-react";
import { roadmapNodes, roadmapStages } from "../data/roadmapSkeleton";
import type { DiagramStep, RoadmapNode } from "../types/schema";
import { CourseEditor, type Field } from "./CourseEditor";
import { MathText } from "./CourseMath";
import { VisualSchemaDiagram } from "./VisualSchemaDiagram";
import "./forward-animation.css";
import "./example.css";

interface LessonWorkbenchProps {
  node: RoadmapNode;
  editable: boolean;
  onBackToMap: () => void;
  onSelectNode: (nodeId: string) => void;
}

function ExampleCode({ node, activeStep, editable }: {
  node: RoadmapNode;
  activeStep: DiagramStep;
  editable: boolean;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const firstLine = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [start, end] = activeStep.codeRange;

  useLayoutEffect(() => {
    const panel = scroll.current;
    const line = firstLine.current;
    if (!panel || !line) return;
    // Scroll within the example, keeping the controls and diagram in place.
    const align = () => {
      panel.scrollTop = line.offsetTop;
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [node.id, start]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(node.fromScratchCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <figure className="example-code">
      <figcaption>
        <span className="example-filename"><Code2 size={16} />{node.codeFilename}</span>
        <div className="example-code-tools">
          {editable && <CourseEditor target={node.id} title="编辑代码"
            fields={[["fromScratchCode", node.codeFilename, node.fromScratchCode]]} />}
          <button className="example-copy" onClick={copyCode} title="复制代码"
            aria-label={copied ? "已复制" : "复制代码"}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
      </figcaption>
      <div className="code-scroll" ref={scroll} tabIndex={0} aria-label={`Python 代码，当前第 ${start} 到 ${end} 行`}>
        {node.fromScratchCode.split("\n").map((line, i) => {
          const number = i + 1;
          const active = number >= start && number <= end;
          const content = line.trimStart();
          return (
            <div key={number} className="code-line" ref={number === start ? firstLine : null}
              data-active={active}>
              <small aria-hidden="true">{number}</small>
              <code><span className="example-indent">{line.slice(0, line.length - content.length)}</span>{content || " "}</code>
            </div>
          );
        })}
      </div>
    </figure>
  );
}

export function LessonWorkbench({ node, editable, onBackToMap, onSelectNode }: LessonWorkbenchProps) {
  const [index, setIndex] = useState(0);
  const stage = roadmapStages.find(s => s.id === node.stageId);
  const steps = node.diagramSteps;
  const activeStep = steps[index];
  const examples = roadmapNodes.filter(n => n.status === "demo-ready");
  const current = examples.findIndex(n => n.id === node.id);
  const previous = examples[current - 1];
  const next = examples[current + 1];
  const base = "diagramSteps." + index + ".";
  const fields: Field[] = [
    ["title", "课程名", node.title],
    [base + "label", "步骤名", activeStep.label],
    [base + "summary", "讲解", activeStep.summary],
    [base + "tensorOrFormula", "公式", activeStep.tensorOrFormula],
    [base + "codeRange.0", "高亮起始行", String(activeStep.codeRange[0])],
    [base + "codeRange.1", "高亮结束行", String(activeStep.codeRange[1])],
    ...node.interviewQuestions.flatMap((qa, i): Field[] => [
      ["interviewQuestions." + i + ".question", "自测题 " + (i + 1), qa.question],
      ["interviewQuestions." + i + ".keyPoints", "参考解答 " + (i + 1), qa.keyPoints],
    ]),
  ];

  return (
    <article className="example-page">
      <button className="backlink" onClick={onBackToMap}>
        <ArrowLeft size={15} /> 学习路线
      </button>
      <header className="lesson-heading">
        <div>
          <span className="kicker"><Code2 size={15} />{stage?.title}</span>
          <h1>{node.title}</h1>
        </div>
        {editable && <CourseEditor target={node.id} title="编辑本节讲解" fields={fields} />}
      </header>
      <section className="trace-player example-player" aria-label="分步图解与代码">
        <div className="trace-transport">
          <div className="trace-counter" aria-live="polite" aria-atomic="true">
            <code>{index + 1} / {steps.length}</code>
            <strong><MathText>{activeStep.label}</MathText></strong>
          </div>
          <div className="trace-controls">
            <button disabled={index === 0} onClick={() => setIndex(index - 1)}>
              <ChevronLeft size={15} /> 上一步
            </button>
            <button disabled={index === steps.length - 1} onClick={() => setIndex(index + 1)}>
              下一步 <ChevronRight size={15} />
            </button>
          </div>
        </div>
        <div className="example-body">
          <div className="example-guide">
            <VisualSchemaDiagram kind={node.diagramKind} steps={steps} activeIdx={index} />
            <p><MathText>{activeStep.summary}</MathText></p>
            <div className="example-formula"><MathText>{activeStep.tensorOrFormula}</MathText></div>
          </div>
          <ExampleCode node={node} activeStep={activeStep} editable={editable} />
        </div>
      </section>
      {node.interviewQuestions.length > 0 && (
        <div className="example-notes">
          {node.interviewQuestions.map((qa, i) => (
            <details className="sheet" key={i}>
              <summary><MathText>{qa.question}</MathText></summary>
              <p><MathText>{qa.keyPoints}</MathText></p>
            </details>
          ))}
        </div>
      )}
      <nav className="lesson-actions" aria-label="切换示例">
        {previous && (
          <button className="button secondary" onClick={() => onSelectNode(previous.id)} title={previous.title}>
            <ArrowLeft size={16} /> 上一讲
          </button>
        )}
        {next && (
          <button className="button dark" onClick={() => onSelectNode(next.id)} title={next.title}>
            下一讲 <ArrowRight size={16} />
          </button>
        )}
      </nav>
    </article>
  );
}
