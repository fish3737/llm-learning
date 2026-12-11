import { MathText } from "./CourseMath";
import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy } from 'lucide-react';
import { RoadmapNode } from '../types/schema';
import { roadmapNodes, roadmapStages } from '../data/roadmapSkeleton';
import { CourseEditor, type Field } from './CourseEditor';
import { VisualSchemaDiagram } from './VisualSchemaDiagram';

interface LessonWorkbenchProps {
  node: RoadmapNode;
  editable: boolean;
  onBackToMap: () => void;
  onSelectNode: (nodeId: string) => void;
}

export const LessonWorkbench: React.FC<LessonWorkbenchProps> = ({
  node,
  editable,
  onBackToMap,
  onSelectNode,
}) => {
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const stage = roadmapStages.find((s) => s.id === node.stageId)!;
  const activeStep = node.diagramSteps[activeStepIdx] || node.diagramSteps[0];
  const codeLines = node.fromScratchCode.split('\n');

  const examples = roadmapNodes.filter(n => n.status === "demo-ready");
  const currentIdx = examples.findIndex((n) => n.id === node.id);
  const prevNode = currentIdx > 0 ? examples[currentIdx - 1] : null;
  const nextNode =
    currentIdx < examples.length - 1 ? examples[currentIdx + 1] : null;

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(node.fromScratchCode); } catch { return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const base = "diagramSteps." + activeStepIdx + ".";
  const fields: Field[] = [
    ["title", "课程名", node.title],
    [base + "label", "步骤名", activeStep.label],
    [base + "summary", "讲解", activeStep.summary],
    [base + "tensorOrFormula", "公式", activeStep.tensorOrFormula],
    [base + "codeRange.0", "高亮起始行", String(activeStep.codeRange[0])],
    [base + "codeRange.1", "高亮结束行", String(activeStep.codeRange[1])],
    ...node.interviewQuestions.flatMap((qa,i): Field[] => [
      ["interviewQuestions." + i + ".question", "自测题 " + (i+1), qa.question],
      ["interviewQuestions." + i + ".keyPoints", "参考解答 " + (i+1), qa.keyPoints],
    ]),
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 pt-8 pb-20">
      {/* 顶部返回与章节切换 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            onClick={onBackToMap}
            className="text-xs font-medium text-[#5d5d5f] hover:underline"
          >
            ← 返回算法图谱
          </button>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[#1d1d1f] sm:text-2xl">
              {node.title}
            </h1>
            <span className="text-xs text-[#868688]">· {stage.title}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {prevNode && (
            <button
              onClick={() => {
                setActiveStepIdx(0);
                onSelectNode(prevNode.id);
              }}
              className="apple-glass inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[#1d1d1f] hover:text-[#5d5d5f]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> 上一讲
            </button>
          )}
          {nextNode && (
            <button
              onClick={() => {
                setActiveStepIdx(0);
                onSelectNode(nextNode.id);
              }}
              className="apple-glass inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[#1d1d1f] hover:text-[#5d5d5f]"
            >
              下一讲 <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Apple 磨砂玻璃双栏工作台：左图式 + 右聚光灯手写代码 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 左栏：架构图式 */}
        <div className="space-y-4 lg:col-span-5">
          <div className="apple-glass rounded-[22px] p-5">
            <div className="mb-3 flex items-center justify-between text-xs text-[#868688]">
              <span className="font-medium text-[#1d1d1f]">架构图示</span>
              <span className="font-mono">
                0{activeStepIdx + 1} / 0{node.diagramSteps.length}
              </span>
            </div>
            <div className="apple-inset rounded-2xl p-3">
              <VisualSchemaDiagram
                kind={node.diagramKind}
                steps={node.diagramSteps}
                activeIdx={activeStepIdx}
              />
            </div>
          </div>

          <div className="apple-glass divide-y divide-black/[0.06] overflow-hidden rounded-[22px]">
            <div className="p-5 space-y-3">
              <div className="trace-transport">
                <b>{activeStep.label}</b>
                <div className="trace-controls">
                  <button disabled={activeStepIdx === 0} onClick={() => setActiveStepIdx(activeStepIdx-1)}>上一步</button>
                  <button disabled={activeStepIdx === node.diagramSteps.length-1} onClick={() => setActiveStepIdx(activeStepIdx+1)}>下一步</button>
                </div>
              </div>
              <p><MathText>{activeStep.summary}</MathText></p>
              <div className="example-formula"><MathText>{activeStep.tensorOrFormula}</MathText></div>
              {editable && <div><CourseEditor target={node.id} title="编辑本节讲解" fields={fields}/></div>}
            </div>
          </div>
        </div>

        {/* 右栏：Xcode 亮白磨砂代码窗口 */}
        <div className="lg:col-span-7">
          <div className="apple-glass overflow-hidden rounded-[22px]">
            <div className="flex items-center justify-between border-b border-black/[0.06] bg-white/50 px-5 py-3">
              <div className="flex items-center gap-3">
                {/* macOS 极简柔和窗口点 */}
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-black/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-black/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-black/15" />
                </div>
                <span className="font-mono text-xs font-medium text-[#1d1d1f]">
                  {node.codeFilename}
                </span>
                <span className="rounded-full bg-[#5d5d5f]/[0.1] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#5d5d5f]">
                  Focus L{activeStep.codeRange[0]}–{activeStep.codeRange[1]}
                </span>
              </div>

              {editable && <CourseEditor target={node.id} title="编辑代码" fields={[["fromScratchCode", node.codeFilename, node.fromScratchCode]]}/>}
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-full bg-black/[0.04] px-3 py-1 font-mono text-xs text-[#6e6e70] hover:bg-black/[0.08] hover:text-[#1d1d1f]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#5d5d5f]" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
            </div>

            <div className="overflow-x-auto bg-white/45 py-3.5 font-mono text-[12.5px] leading-6">
              {codeLines.map((line, i) => {
                const ln = i + 1;
                const focused =
                  ln >= activeStep.codeRange[0] && ln <= activeStep.codeRange[1];

                return (
                  <div
                    key={ln}
                    className={`flex px-4 transition-opacity duration-150 ${
                      focused
                        ? 'border-l-[3px] border-[#5d5d5f] bg-[#5d5d5f]/[0.07] text-[#1d1d1f] opacity-100'
                        : 'border-l-[3px] border-transparent text-[#1d1d1f] opacity-35 hover:opacity-80'
                    }`}
                  >
                    <span className="w-8 select-none pr-3 text-right text-[11px] text-[#868688]">
                      {ln}
                    </span>
                    <pre className="whitespace-pre">{line || ' '}</pre>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 底部：面试核心考点玻璃卡 */}
      <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
        {node.interviewQuestions.map((qa, i) => (
          <div key={i} className="apple-glass rounded-[20px] p-5 space-y-1.5">
            <div className="text-xs font-semibold text-[#1d1d1f]">
              面试追问：{qa.question}
            </div>
            <p className="text-xs leading-relaxed text-[#6e6e70]">
              {qa.keyPoints}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
