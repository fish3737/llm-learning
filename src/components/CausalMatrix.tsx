import type { CSSProperties, ReactNode } from "react";

export const tokens = [..."猫爱吃鱼"];
export type Matrix = number[][];

export function number(value: number, places = 3) {
  if (value === -Infinity) return "−∞";
  if (value === 0) return "0";
  return value.toFixed(places).replace("-", "−");
}

export function Vector({ values, places = 3 }: { values: number[]; places?: number }) {
  return <span className="causal-vector">[{values.map(v => number(v, places)).join(", ")}]</span>;
}

type MatrixProps = {
  title: string; values: Matrix; query?: number; columns?: string[]; corner?: string;
  kind?: "mask" | "weights"; places?: number; highlightColumn?: number;
  symbol?: string; sweep?: "row" | "column"; renderCell?: (row: number, column: number, value: number) => ReactNode;
  reveal?: number; before?: Matrix; zeroExperiment?: boolean; animateScale?: boolean;
};

export function TensorTable({ title, values, query, columns = tokens, corner = "Q╲K", kind, places = 3,
  highlightColumn, reveal, before, zeroExperiment, animateScale, symbol, sweep, renderCell }: MatrixProps) {
  return <figure className="causal-matrix">
    <figcaption>{title}{symbol && <small>{symbol} · {values.length} × {columns.length}</small>}</figcaption>
    <table aria-label={title}>
      <thead><tr><th scope="col">{corner}</th>{columns.map((col, j) =>
        <th scope="col" key={col} data-focus={j === highlightColumn}>{col}</th>)}</tr></thead>
      <tbody>{values.map((row, i) => <tr key={i} data-selected={i === query}>
        <th scope="row">{tokens[i]}</th>{row.map((value, j) => {
          const future = j > i;
          const was = before?.[i][j];
          const changes = was !== undefined && was !== value;
          const masked = value === -Infinity;
          const waiting = i === query && reveal !== undefined && j >= reveal;
          const operand = (sweep === "row" && i === query) || (sweep === "column" && j === highlightColumn);
          const style = {
            "--ink-amount": kind === "weights" ? (7 + value * 49) + "%" : undefined,
            "--cell-delay": changes ? (i * 4 + j - 1) * 56 + "ms" : undefined,
            "--pair-order": operand ? (sweep === "row" ? j : i) : undefined,
          } as CSSProperties;
          let tone = "";
          if (kind === "mask") tone = future ? "blocked" : "allowed";
          else if (masked || (kind === "weights" && (value === 0 || (future && !zeroExperiment)))) tone = "blocked";
          else if (kind === "weights") tone = future ? "leak" : "weighted";
          return <td key={j} style={style} data-value={value} data-tone={tone} data-operand={operand || undefined}
            data-focus={j === highlightColumn && (query === undefined || i === query)}>
            {renderCell ? renderCell(i, j, value) : <span className={"causal-cell" + (changes ? " causal-replace" : "") + (animateScale ? " causal-scale" : "")}>
              {changes && <span className="causal-cell-old" aria-hidden="true">{number(was, places)}</span>}
              <span className="causal-cell-new">{waiting ? "·" : number(value, places)}</span>
            </span>}
          </td>;
        })}</tr>)}</tbody>
    </table>
  </figure>;
}

export function QueryPicker({ query, onPick, label = "Query" }: { query: number; onPick: (row: number) => void; label?: string }) {
  return <>
    <div className="causal-axis">{label}</div>
    <div className="causal-query-row" role="group" aria-label={"当前 " + label}>
      {tokens.map((word, j) => <button key={word} type="button" aria-pressed={query === j} onClick={() => onPick(j)}>{word}</button>)}
    </div>
  </>;
}

export function MaskFill({ zero, setZero }: { zero: boolean; setZero: (zero: boolean) => void }) {
  return (
    <div className="causal-control-line"><span>掩码填充值</span>
      <div className="causal-switch" role="group" aria-label="掩码填充值">
        <button type="button" aria-pressed={!zero} onClick={() => setZero(false)}>−∞</button>
        <button type="button" aria-pressed={zero} onClick={() => setZero(true)}>0</button>
      </div>
    </div>
  );
}
