import { Equation, MathText } from "./CourseMath";
import { Fragment, useMemo, useState } from "react";
import { sitePath } from "../paths";
import { LessonCode, type CodeScope } from "./LessonCode";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Download,
  Layers3,
} from "lucide-react";

import { CourseEditor, type Field } from "./CourseEditor";
import { ForwardAnimation, type TraceFrame } from "./ForwardAnimation";
import { AttentionDiagram, type AttentionTensors } from "./AttentionDiagram";
import { CausalDiagram } from "./CausalDiagram";

import { VocabularyDiagram } from "./VocabularyDiagram";
import type { DecoderData } from "./vocabularyMath";
import { ResidualDiagram } from "./ResidualDiagram";
import type { Matrix } from "./CausalMatrix";
import { LayerNormDiagram } from "./LayerNormDiagram";
import { layerNorm, type NormInputs } from "./layerNormMath";
import { applyFFNInput, FeedForwardDiagram, type FeedForwardData } from "./FeedForwardDiagram";

function LectureParagraph({ text }: { text: string }) {
  if (text.startsWith("### ")) return <h3 className="lecture-subheading"><MathText>{text.slice(4)}</MathText></h3>;
  if (text.startsWith("- ")) return <ul className="prose">{text.split("\n").map((item, i) =>
    <li key={i}><MathText>{item.replace(/^- /, "")}</MathText></li>)}</ul>;
  return <p className="prose">{text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => part.startsWith("**")
    ? <strong key={i}><MathText>{part.slice(2, -2)}</MathText></strong>
    : <MathText key={i}>{part}</MathText>)}</p>;
}

export interface Step {
  id: string;
  title: string;
  formula: string;
  lead: string;
  body: string;
  layout?: {
    formulaAfter: number;
    diagramAfter: number;
    excerpt?: { after: number; lineStarts: string[] };
  };
  start: number;
  end: number;
}
export interface Course {
  id: string;
  title: string;
  intro: string;
  steps: Step[];
  code: string;
  trace: Record<string, TraceFrame[]>;
  ffnData: FeedForwardData;
  decoder: DecoderData;
  attentionWalk: { code: string; tensors: AttentionTensors };
}

export function TeachingCourse({
  course,
  active,
  onStep,
  editable,
}: {
  course: Course;
  editable: boolean;
  active: string;
  onStep: (id: string) => void;
}) {
  const [entry, setEntry] = useState({id: "", frame: 0});
  const [scope, setScope] = useState<CodeScope>("fragment");
  const model = course.ffnData;
  const [experiment, setExperiment] = useState<NormInputs | null>(null);
  const original = useMemo(() => ({...model.norm2, residual: model.residual}), [model]);
  const inputs = experiment ?? original;
  const rows = useMemo(() => layerNorm(inputs), [inputs]);
  const ffn = useMemo(() => {
    if (!experiment) return model;
    const values = rows.map((row, r) => row.output.map((value, c) =>
      inputs.residual[r] === original.residual[r] && inputs.gamma[c] === original.gamma[c] &&
      inputs.beta[c] === original.beta[c] ? model.x[r][c] : value));
    return applyFFNInput(model, inputs.residual, values);
  }, [experiment, inputs, original, rows, model]);
  const idx = Math.max(
    0,
    course.steps.findIndex((s) => s.id === active),
  );
  const step = course.steps[idx];
  const walk = step.id === "heads" ? course.attentionWalk : undefined;
  const drawDiagram = step.id === "attention"
    ? (_: TraceFrame, index: number) => <CausalDiagram index={index} tensors={course.attentionWalk.tensors}/>
    : step.id === "block" ? (_: TraceFrame, index: number) => <ResidualDiagram stage={index}
        x={course.trace.block[0].values as Matrix} update={course.trace.block[1].values as Matrix}
        y={course.ffnData.residual} heads={course.attentionWalk.tensors.V.length} depth={course.attentionWalk.tensors.V[0][0].length}/>
    : step.id === "layernorm" ? (_: TraceFrame, index: number) =>
      <LayerNormDiagram stage={index} inputs={inputs} rows={rows} output={ffn.x} original={original}
        onChange={setExperiment} enterFFN={() => changeChapter("ffn", 1)}/>
    : step.id === "ffn" ? (_: TraceFrame, index: number, goTo: (i: number) => void) => <FeedForwardDiagram data={ffn} stage={index} goTo={goTo} chapter={changeChapter}/>
    : step.id === "logits" ? (_: TraceFrame, index: number, goTo: (i: number) => void) =>
      <VocabularyDiagram data={course.decoder} ffn={ffn} original={model} stage={index} goTo={goTo} chapter={changeChapter}
        attention={course.trace.attention[4].values as Matrix}/>
    : walk ? (frame: TraceFrame) => frame.phase && <AttentionDiagram phase={frame.phase} tensors={walk.tensors}/> : undefined;
  const paragraphs = step.body.split(/\n\s*\n/);
  const layout = step.layout ?? { formulaAfter: 1, diagramAfter: 2 };
  // If an author shortens the text, keep the figures after its last paragraph.
  const after = (paragraph: number) => Math.min(paragraph, paragraphs.length) - 1;
  function changeChapter(id: string, frame = 0) {
    setEntry({id, frame});
    onStep(id);
    requestAnimationFrame(() => document.getElementById("lesson-title")?.scrollIntoView({ block: "start" }));
  }
  const prefix = "steps." + idx + ".";
  const labels = { title: "章节名", lead: "讲解标题", body: "正文（空行分段）", formula: "公式（LaTeX）" } as const;
  const textFields: Field[] = (Object.keys(labels) as (keyof typeof labels)[]).map(key => [prefix + key, labels[key], step[key]]);
  const frameFields: Field[] = course.trace[step.id].flatMap((frame,i) => {
    const fields = (["label","title","description","line"] as const).map((key,j): Field => [
      prefix + "frames." + i + "." + key,
      "第 " + (i+1) + " 步 · " + ["步骤名","图标题","图注","高亮代码行的开头"][j],
      frame[key],
    ]);
    if (frame.endLine !== undefined) fields.push([prefix + "frames." + i + ".endLine", "第 " + (i+1) + " 步 · 代码结束行的开头", frame.endLine]);
    return fields;
  });
  return (
    <div className="course-reader">
      <a className="backlink" href={sitePath("/")}>
        <ArrowLeft size={15} /> 学习路线
      </a>
      <div className="lesson-heading">
        <div>
          <span className="kicker">
            <BookOpen size={15} /> Transformer 核心架构
          </span>
          <h1>{course.title}</h1>
          <p><MathText>{course.intro}</MathText></p>
        </div>
        <div className="author-tools">
          {editable && <CourseEditor target="lesson" title="编辑课程信息" fields={[["title","课程名",course.title],["intro","简介",course.intro]]} />}
        <a
          className="button secondary"
          href={sitePath("/downloads/tiny_transformer.py")}
          download
        >
          <Download size={16} /> 下载完整代码
        </a>
        </div>
      </div>
      <div className="step-tabs" aria-label="课程步骤">
        {course.steps.map((s, i) => (
          <button
            key={s.id}
            className={s.id === step.id ? "selected" : ""}
            onClick={() => {setEntry({id: s.id, frame: 0}); onStep(s.id);}}
            aria-current={s.id === step.id ? "step" : undefined}
          >
            <span>{i + 1}</span>
            {s.title}
          </button>
        ))}
      </div>
      <article className="sheet explanation" aria-labelledby="lesson-title">
        <div className="kicker">
          <Layers3 size={15} /> 图解 · {idx + 1} / {course.steps.length}
        </div>
        <h2 id="lesson-title"><MathText>{step.lead}</MathText></h2>
        {editable && <div className="author-tools lesson-editors">
          <CourseEditor target="lesson" title="编辑本节讲解" fields={textFields}/>
          <CourseEditor target="lesson" title="编辑图解" fields={frameFields}/>
        </div>}
        <div className="lesson-flow">
          {paragraphs.map((paragraph, i) => (
            <Fragment key={step.id + i}>
              <LectureParagraph text={paragraph}/>
              {layout.excerpt && i === after(layout.excerpt.after) && (
                <LessonCode course={course} step={step} lineStarts={layout.excerpt.lineStarts} editable={editable} onStep={onStep}/>
              )}
              {i === after(layout.formulaAfter) && (
                <div className="formula"><Equation source={step.formula} display/></div>
              )}
              {i === after(layout.diagramAfter) && (
                <ForwardAnimation key={step.id} initialIndex={entry.id === step.id ? entry.frame : 0} frames={course.trace[step.id]}
                  renderDiagram={drawDiagram}
                  renderCode={frame => (
                    <LessonCode course={course} step={step} lineStarts={[frame.line]} endLine={frame.endLine}
                      emphasis={frame.emphasis} scope={scope} onScopeChange={setScope} editable={editable} onStep={onStep}/>
                  )}/>
              )}
            </Fragment>
          ))}
          <LessonCode course={course} step={step} scope="section" editable={editable} onStep={onStep}/>
        </div>
      </article>
      <div className="lesson-actions">
        {idx > 0 && (
          <button
            className="button secondary"
            onClick={() => changeChapter(course.steps[idx - 1].id)}
          >
            <ArrowLeft size={16} /> 上一节
          </button>
        )}
        {idx < course.steps.length - 1 ? (
          <button
            className="button dark"
            onClick={() => changeChapter(course.steps[idx + 1].id)}
          >
            下一节 <ArrowRight size={16} />
          </button>
        ) : (
          <a className="button dark" href={sitePath("/")}>
            返回路线
          </a>
        )}
      </div>
    </div>
  );
}
