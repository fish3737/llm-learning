import { MathText } from "./CourseMath";
import { useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EmbeddingLookup, PositionCurves, type LookupPreview } from "./EmbeddingDiagram";
import type { AttentionPhase } from "./AttentionDiagram";
import "./forward-animation.css";

export interface TraceFrame {
  label: string;
  title: string;
  line: string;
  rows: string[];
  columns: string[];
  values: (number | null)[][];
  description: string;
  phase?: AttentionPhase;
  endLine?: string;
  emphasis?: string[];
  lookup?: LookupPreview;
  curves?: number[][];
}

function display(value: number | null) {
  if (value === null) return "−∞";
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(2).replace("-0.00", "0.00");
}

export function ForwardAnimation({ frames, renderCode, renderDiagram, initialIndex = 0 }: {
  initialIndex?: number;
  frames: TraceFrame[];
  renderCode: (frame: TraceFrame) => ReactNode;
  renderDiagram?: (frame: TraceFrame, index: number, goTo: (index: number) => void) => ReactNode;
}) {
  const [index, setIndex] = useState(initialIndex);
  const frame = frames[index];
  const maximum = Math.max(0.001, ...frame.values.flat().map(v => Math.abs(v ?? 0)));

  return (
    <div className={"trace-player" + (renderDiagram ? " attention-player" : "")}>
      <div className="trace-transport">
        <div className="trace-counter" aria-live="polite">
          <span><MathText>{renderDiagram ? frame.title : frame.label}</MathText></span> <code>{index + 1} / {frames.length}</code>
        </div>
        <div className="trace-controls">
          <button disabled={index === 0} onClick={() => setIndex(index - 1)}>
            <ChevronLeft size={15} /> 上一步
          </button>
          <button disabled={index === frames.length - 1} onClick={() => setIndex(index + 1)}>
            下一步 <ChevronRight size={15} />
          </button>
        </div>
      </div>
      {renderDiagram && renderCode(frame)}
      <div className="trace-canvas">
        {renderDiagram ? renderDiagram(frame, index, setIndex) : <>
        <div className="trace-matrix-title">
          <strong><MathText>{frame.title}</MathText></strong>
          <code>{frame.rows.length} × {frame.columns.length}</code>
        </div>
        {frame.lookup && <EmbeddingLookup lookup={frame.lookup}/>}
        {frame.curves && <PositionCurves samples={frame.curves}/>}
        <div className="trace-table-wrap">
          <table key={index} className="trace-table" aria-label={frame.title}>
            <thead><tr><td />{frame.columns.map((c, j) => <th scope="col" key={j}>{c}</th>)}</tr></thead>
            <tbody>{frame.values.map((row, i) => (
              <tr key={i}>
                <th scope="row">{frame.rows[i]}</th>
                {row.map((v, j) => {
                  const shade = Math.abs(v ?? 0) / maximum;
                  const style = {
                    "--trace-fill": `rgba(79,80,85,${shade > 0.83 ? 0.84 : 0.04 + shade * 0.47})`,
                    "--trace-ink": shade > 0.83 ? "white" : "#27282b"
                  } as CSSProperties;
                  return <td key={j}><span style={style} className={"trace-value" + (v === null ? " masked" : "")}>{frame.lookup || frame.curves ? v?.toFixed(3) : display(v)}</span></td>;
                })}
              </tr>
            ))}</tbody>
          </table>
        </div>
        </>}
      </div>
      <div className="trace-caption"><MathText>{frame.description}</MathText></div>
      {!renderDiagram && renderCode(frame)}
    </div>
  );
}
