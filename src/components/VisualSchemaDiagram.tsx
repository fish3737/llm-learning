import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import type { DiagramStep, RoadmapNode } from "../types/schema";
import { MathText } from "./CourseMath";

interface VisualSchemaDiagramProps {
  kind: RoadmapNode["diagramKind"];
  steps: DiagramStep[];
  activeIdx: number;
}

const rewards = [1, 0, 1];
const mean = rewards.reduce((sum, value) => sum + value, 0) / rewards.length;
const variance = rewards.reduce((sum, value) => sum + (value - mean) ** 2, 0) / rewards.length;
const advantages = rewards.map(reward => (reward - mean) / (Math.sqrt(variance) + 1e-6));

function GroupDiagram({ activeIdx }: { activeIdx: number }) {
  return (
    <figure className="example-group" aria-label="组内采样示例">
      <div className="group-node group-prompt" aria-current={activeIdx === 0 ? "step" : undefined}>
        同一问题 q · 采样 3 条回答
      </div>
      <div className="group-branches">
        {rewards.map((reward, i) => (
          <div className="group-node" key={i} aria-current={activeIdx === 1 ? "step" : undefined}>
            <span>回答 o<sub>{i + 1}</sub></span>
            <b>奖励 {reward > 0 ? "+" : ""}{reward}</b>
          </div>
        ))}
      </div>
      <div className="group-node group-normalize" aria-current={activeIdx === 1 ? "step" : undefined}>
        <strong>组内归一化</strong>
        <code>A ≈ [{advantages.map(value => value.toFixed(2)).join(", ")}]</code>
      </div>
      <ArrowDown size={16} aria-hidden="true" />
      <div className="group-loss">
        <div className="group-node" aria-current={activeIdx === 2 ? "step" : undefined}>策略比率裁剪</div>
        <ArrowRight size={16} aria-hidden="true" />
        <div className="group-node" aria-current={activeIdx === 3 ? "step" : undefined}>KL 惩罚与掩码聚合</div>
      </div>
    </figure>
  );
}

export function VisualSchemaDiagram({ kind, steps, activeIdx }: VisualSchemaDiagramProps) {
  if (kind === "rl-group") return <GroupDiagram activeIdx={activeIdx} />;
  // Each example has four stages. The harness also sends its result back to the start.
  const loop = kind === "harness-loop";
  const arrows = [ArrowRight, ArrowDown, ArrowLeft, loop ? ArrowUp : null];
  const fourSteps = steps.length === 4;
  return (
    <ol className="example-flow" data-grid={fourSteps} aria-label={loop ? "执行循环" : "计算流程"}>
      {steps.map((step, i) => {
        const Arrow = fourSteps ? arrows[i] : i < steps.length - 1 ? ArrowDown : null;
        return (
          <li key={step.id} aria-current={i === activeIdx ? "step" : undefined}>
            <strong><MathText>{step.label}</MathText></strong>
            <code>L{step.codeRange[0]}–{step.codeRange[1]}</code>
            {Arrow && <Arrow className="example-arrow" size={17} aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}
