import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { QueryPicker, number, tokens, type Matrix } from "./CausalMatrix";
import "./ffn.css";
import type { NormParameters } from "./layerNormMath";

export type FeedForwardData = {
  norm2: NormParameters;
  residual: Matrix;
  x: Matrix;
  w1: Matrix;
  b1: number[];
  w2: Matrix;
  b2: number[];
  z1: Matrix;
  h: Matrix;
  z2: Matrix;
  activation: string;
};
const dims = (m: Matrix) => m.length + " × " + m[0].length;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export function affine(x: Matrix, w: Matrix, b: number[]) {
  return x.map((row) => b.map((bias, c) => row.reduce((sum, value, k) => sum + value * w[k][c], bias)));
}
// Normal CDF via the Abramowitz–Stegun erf approximation (error below 1.5e-7).
function gelu(z: number) {
  const x = Math.abs(z) / Math.sqrt(2),
    t = 1 / (1 + 0.3275911 * x);
  const p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return z * 0.5 * (1 + Math.sign(z) * (1 - p * Math.exp(-x * x)));
}
export function applyFFNInput(data: FeedForwardData, residual: Matrix, x: Matrix): FeedForwardData {
  const z1 = affine(x, data.w1, data.b1);
  const h = z1.map(row => row.map(gelu));
  return { ...data, residual, x, z1, h, z2: affine(h, data.w2, data.b2) };
}
type GridProps = {
  name: string;
  m: Matrix;
  row?: number;
  col?: number;
  tone?: string;
  rowNames?: string[];
  columnNames?: string[];
  operator?: string;
  axes?: "token" | "feature" | "bias";
  pickRow?: number;
  sweep?: "row" | "column";
  onPick?: (r: number, c: number) => void;
  conceal?: (r: number, c: number) => boolean;
  places?: number;
};
export function Grid({
  name,
  m,
  row,
  col,
  tone = "input",
  axes = "token",
  rowNames,
  columnNames,
  operator,
  onPick,
  pickRow,
  sweep,
  conceal,
  places = 3,
}: GridProps) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || col === undefined) return;
    const th = el.querySelectorAll("thead th")[col + 1];
    if (!th) return;
    const rect = th.getBoundingClientRect(),
      bounds = el.getBoundingClientRect();
    if (rect.right > bounds.right - 4) el.scrollLeft += rect.right - bounds.right + 6;
    if (rect.left < bounds.left + 30) el.scrollLeft += rect.left - bounds.left - 32;
  }, [col, m[0].length]);
  return (
    <figure className="ff-grid" data-tone={tone} style={{"--matrix-columns": m[0].length} as CSSProperties}>
      <figcaption>
        {operator && <span className="ff-operator">{operator}</span>}
        <b>{name}</b>
        <small>{axes === "bias" ? m[0].length : dims(m)}</small>
      </figcaption>
      <div className="ff-scroll" ref={box} tabIndex={0} aria-label={name + " 可滚动矩阵"}>
        <table aria-label={name}>
          <thead>
            <tr>
              <th>{axes === "token" ? "字" : ""}</th>
              {range(m[0].length).map((c) => (
                <th key={c} data-lit={c === col}>
                  {columnNames?.[c] ?? c + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {m.map((v, r) => (
              <tr key={r}>
                <th scope="row" data-lit={row === r}>
                  {rowNames?.[r] ?? (axes === "token" ? tokens[r] : axes === "bias" ? "b" : r + 1)}
                </th>
                {v.map((n, c) => {
                  const selected =
                    (row !== undefined || col !== undefined) &&
                    (row === undefined || row === r) &&
                    (col === undefined || col === c);
                  const value = conceal?.(r, c) ? "·" : number(n, places);
                  return (
                    <td
                      key={c}
                      data-lit={selected}
                      data-value={n}
                      className={selected && sweep ? "ff-operand" : undefined}
                      style={
                        selected && sweep
                          ? ({
                              "--pair-delay": (sweep === "row" ? c / m[0].length : r / m.length) * 320 + "ms",
                            } as CSSProperties)
                          : undefined
                      }
                    >
                      {onPick && (pickRow === undefined || pickRow === r) ? (
                        <button
                          type="button"
                          aria-pressed={selected}
                          aria-label={name + " 第" + (r + 1) + "行 第" + (c + 1) + "列"}
                          onClick={() => onPick(r, c)}
                        >
                          {value}
                        </button>
                      ) : (
                        value
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
function Paths({ row }: { row: number }) {
  return (
    <div className="ff-paths">
      {["因果注意力", "逐位置 FFN"].map((title, p) => (
        <figure key={title}>
          <figcaption>{title}</figcaption>
          <svg
            viewBox="0 0 240 138"
            role="img"
            aria-label={p ? "每行独立通过同一套 FFN 参数" : "每个 Query 连接自身与此前的 Token"}
          >
            {tokens.flatMap((_, i) =>
              tokens.map(
                (__, j) =>
                  (p ? i === j : j <= i) && (
                    <line
                      key={i + "-" + j}
                      x1={30 + 60 * j}
                      x2={30 + 60 * i}
                      y1={23}
                      y2={115}
                      stroke={i === row ? "#536f9d" : "#dce1e9"}
                      strokeWidth={i === row ? 2.4 : 1}
                    />
                  ),
              ),
            )}
            {tokens.map((word, i) => (
              <g key={word}>
                {[18, 129].map((y) => (
                  <text
                    key={y}
                    x={30 + i * 60}
                    y={y}
                    textAnchor="middle"
                    fill={i === row ? "#3a5681" : "#62656f"}
                  >
                    {word}
                  </text>
                ))}
                {p === 1 && (
                  <g>
                    <rect x={9 + i * 60} y="53" rx="6" width="42" height="24" fill="#edeaf5" />
                    <text x={30 + i * 60} y="69" textAnchor="middle" fontSize="12">
                      FFN
                    </text>
                  </g>
                )}
              </g>
            ))}
          </svg>
          <p>
            {p
              ? "四条路径共享 W₁、b₁、W₂、b₂。"
              : "「" + tokens[row] + "」聚合「" + tokens.slice(0, row + 1).join("、") + "」的信息。"}
          </p>
        </figure>
      ))}
    </div>
  );
}
function Overview({ data: d }: { data: FeedForwardData }) {
  const layers: [string, Matrix][] = [
    ["X", d.x],
    ["Linear 1 · Z₁", d.z1],
    [d.activation + " · H", d.h],
    ["Linear 2 · Z₂", d.z2],
  ];
  return (
    <div className="ff-overview">
      {layers.map(([name, m], i) => (
        <figure key={name}>
          <figcaption>{name}</figcaption>
          <svg viewBox={"0 0 " + d.z1[0].length * 4 + " 24"} aria-label={name + " " + dims(m)}>
            {m.map((r, k) =>
              r.map((_, j) => (
                <rect
                  key={k + "-" + j}
                  x={(d.z1[0].length - m[0].length) * 2 + j * 4 + 0.35}
                  y={k * 6}
                  width="3.3"
                  height="5"
                  fill={["#7893b3", "#917ab3", "#b38b68", "#6c80aa"][i]}
                  style={{ animationDelay: i * 180 + "ms" }}
                />
              )),
            )}
          </svg>
          <small>{dims(m)}</small>
        </figure>
      ))}
    </div>
  );
}
function Projection({
  input,
  w,
  b,
  output,
  row,
  onRow,
  first,
}: {
  input: Matrix;
  w: Matrix;
  b: number[];
  output: Matrix;
  row: number;
  onRow: (r: number) => void;
  first: boolean;
}) {
  const [col, setCol] = useState(0),
    [mode, setMode] = useState<"cell" | "row" | "all">("cell"),
    [filled, setFilled] = useState<Set<number>>(() => new Set());
  const width = b.length,
    cell = row * width + col;
  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        setFilled((previous) => new Set(previous).add(cell));
        if (mode === "cell") return;
        if ((mode === "row" && col === width - 1) || cell === output.length * width - 1) {
          setMode("cell");
          return;
        }
        const next = cell + 1;
        onRow(Math.floor(next / width));
        setCol(next % width);
      },
      mode === "cell" ? 450 : 680,
    );
    return () => window.clearTimeout(timer);
  }, [cell, col, mode, width, onRow, output.length]);
  function pick(r: number, c: number) {
    setMode("cell");
    onRow(r);
    setCol(c);
  }
  const src = first ? "X" : "H",
    weight = first ? "W₁" : "W₂",
    bias = first ? "b₁" : "b₂",
    dest = first ? "Z₁" : "Z₂";
  return (
    <>
      <div className="ff-product">
        <Grid key={"x" + cell} name={src} m={input} row={row} sweep="row" />
        <i>×</i>
        <Grid key={"w" + cell} name={weight} m={w} col={col} sweep="column" axes="feature" tone="weight" />
        <i>+</i>
        <Grid name={bias} m={[b]} col={col} axes="bias" tone="weight" />
        <i>=</i>
        <Grid
          name={dest}
          m={output}
          row={row}
          col={col}
          tone="output"
          onPick={pick}
          conceal={(r, c) => !filled.has(r * width + c)}
        />
      </div>
      <div className="ff-tools">
        <button
          onClick={() => {
            const n = (cell + 1) % (output.length * width);
            setFilled((s) => new Set(s).add(cell));
            pick(Math.floor(n / width), n % width);
          }}
        >
          下一格
        </button>
        <button
          onClick={() => {
            setCol(0);
            setFilled((s) => new Set([...s].filter((n) => Math.floor(n / width) !== row)));
            setMode("row");
          }}
        >
          计算本行
        </button>
        <button
          onClick={() => {
            if (mode !== "cell") {
              setMode("cell");
              return;
            }
            onRow(0);
            setCol(0);
            setFilled(new Set());
            setMode("all");
          }}
        >
          {mode === "cell" ? "播放完整矩阵" : "停止播放"}
        </button>
      </div>
      <div className="ff-detail" key={cell}>
        <b>
          {dest} ·「{tokens[row]}」第 {col + 1} 维
        </b>
        <p>
          {src} 第 {row + 1} 行 × {weight} 第 {col + 1} 列，加上 {bias} 的第 {col + 1} 项。
        </p>
        <div className="ff-terms">
          {input[row].map((x, k) => (
            <span key={k}>
              {k > 0 ? " + " : ""}({number(x)} × {number(w[k][col])})
            </span>
          ))}{" "}
          <span> + ({number(b[col])})</span> ≈ <strong>{number(output[row][col], 4)}</strong>
        </div>
      </div>
    </>
  );
}
function Curve({ z }: { z: number }) {
  const limit = Math.max(3, Math.ceil(Math.abs(z))),
    px = (v: number) => 116 + (v / limit) * 96,
    py = (v: number) => 86 - (v / limit) * 66;
  const x = px(z),
    y = py(gelu(z));
  const points = range(121)
    .map((i) => {
      const a = (i / 60 - 1) * limit;
      return px(a) + "," + py(gelu(a));
    })
    .join(" ");
  return (
    <svg viewBox="0 0 236 171" className="ff-curve" role="img" aria-label="GELU 函数曲线">
      <path d="M 12 86 H 223 M 116 158 V 9" fill="none" stroke="#adb2c0" />
      <text x="225" y="89">
        z
      </text>
      <text x="120" y="14">
        h
      </text>
      <text x="104" y="101">
        0
      </text>
      <polyline points={points} stroke="#856baa" strokeWidth="2.5" fill="none" />
      <path d={"M " + x + " 86 V " + y + " H 116"} stroke="#7f8ca5" fill="none" strokeDasharray="3 3" />
      <circle cx={x} cy={y} r="4.2" fill="#4d6695" />
    </svg>
  );
}
function Activation({
  data: d,
  h,
  row,
  onRow,
}: {
  data: FeedForwardData;
  h: Matrix;
  row: number;
  onRow: (n: number) => void;
}) {
  const [col, setCol] = useState(0);
  const pick = (r: number, c: number) => {
    onRow(r);
    setCol(c);
  };
  const z = d.z1[row][col];
  return (
    <>
      <div className="ff-activation">
        <Grid name="Z₁" m={d.z1} row={row} col={col} onPick={pick} />
        <figure>
          <figcaption>{d.activation}</figcaption>
          <Curve z={z} />
        </figure>
        <Grid name="H" m={h} row={row} col={col} onPick={pick} tone="activation" />
      </div>
      <p className="ff-detail" key={row + "-" + col}>
        「{tokens[row]}」第 {col + 1} 维　{number(z, 4)} → {number(h[row][col], 4)}。
      </p>
    </>
  );
}
function Experiment({ data: d, baseline }: { data: FeedForwardData; baseline: Matrix }) {
  const [col, setCol] = useState(0),
    [overrides, setOverrides] = useState<Record<number, string>>({});
  const x = d.x.map((r, i) =>
    i !== 2
      ? r
      : r.map((v, j) => {
          const raw = overrides[j];
          return raw?.trim() && Number.isFinite(Number(raw)) ? Number(raw) : v;
        }),
  );
  const z = affine(x, d.w1, d.b1),
    out = affine(
      z.map((r) => r.map(gelu)),
      d.w2,
      d.b2,
    );
  const diff = out.map((r, i) => r.map((n, j) => n - baseline[i][j]));
  return (
    <>
      <div className="ff-tools">
        <label>
          「吃」的特征{" "}
          <select value={col} onChange={(e) => setCol(+e.target.value)}>
            {range(x[0].length).map((c) => (
              <option key={c} value={c}>
                第 {c + 1} 维
              </option>
            ))}
          </select>
        </label>
        <label>
          输入值{" "}
          <input
            type="number"
            step="0.1"
            value={overrides[col] ?? d.x[2][col]}
            onChange={(e) => setOverrides({ ...overrides, [col]: e.target.value })}
          />
        </label>
        <button onClick={() => setOverrides({})}>恢复原值</button>
      </div>
      <div className="ff-comparison">
        <Grid name="直接输入 X" m={x} row={2} col={col} onPick={(_, c) => setCol(c)} pickRow={2} />
        <div className="ff-shared">→ 共享 FFN →</div>
        <Grid name="实验输出" m={out} row={2} tone="output" />
      </div>
      <Grid name="输出变化（实验值 − 原值）" m={diff} row={2} tone="output" />
    </>
  );
}
export function FeedForwardDiagram({
  data: d,
  stage,
  goTo,
  chapter,
}: {
  data: FeedForwardData;
  stage: number;
  goTo: (i: number) => void;
  chapter: (id: string, frame?: number) => void;
}) {
  const [row, setRow] = useState(2),
    [revision, reset] = useState(0),
    [dim, setDim] = useState(0);
  const h = d.h,
    output = d.z2;
  const baseline = useMemo(() => {
    const z = affine(d.x, d.w1, d.b1);
    return affine(
      z.map((r) => r.map(gelu)),
      d.w2,
      d.b2,
    );
  }, [d]);
  const hidden = useMemo(() => d.residual.map((v, r) => v.map((x, c) => x + output[r][c])), [d, output]);
  const section = (n: number) => goTo(n);
  return (
    <section className="causal-diagram ff-diagram" aria-label="前馈网络交互图" data-stage={stage + 1}>
      {stage !== 5 && (
        <QueryPicker
          label="Token"
          query={row}
          onPick={(r) => {
            setRow(r);
            reset((n) => n + 1);
          }}
        />
      )}
      {stage === 0 && <Paths row={row} />}
      {stage === 1 && (
        <>
          <div className="ff-comparison">
            <Grid name="第一次残差 R" m={d.residual} row={row} />
            <b>LayerNorm₂ →</b>
            <Grid name="直接输入 X" m={d.x} row={row} />
          </div>
          <Overview data={d} />
          <p>
            始终是 {tokens.length} 个字。每行的特征数从 {d.x[0].length} 扩到 {d.z1[0].length}，再回到{" "}
            {d.z2[0].length}。
          </p>
        </>
      )}
      {(stage === 2 || stage === 4) && (
        <>
          <Projection
            key={stage + "-" + revision}
            input={stage === 2 ? d.x : h}
            w={stage === 2 ? d.w1 : d.w2}
            b={stage === 2 ? d.b1 : d.b2}
            output={stage === 2 ? d.z1 : output}
            row={row}
            onRow={setRow}
            first={stage === 2}
          />
          {stage === 4 && (
            <div className="ff-pair">
              <Grid name="FFN 输入 X" m={d.x} row={row} />
              <Grid name="FFN 输出 Z₂" m={output} row={row} tone="output" />
            </div>
          )}
        </>
      )}
      {stage === 3 && <Activation data={d} h={h} row={row} onRow={setRow} />}
      {stage === 5 && <Experiment data={d} baseline={baseline} />}
      {stage === 6 && (
        <BlockSummary
          residual={d.residual}
          output={output}
          hidden={hidden}
          row={row}
          dim={dim}
          onPick={(r, c) => {
            setRow(r);
            setDim(c);
          }}
          chapter={chapter}
          goTo={section}
        />
      )}
    </section>
  );
}

function BlockSummary({
  residual,
  output,
  hidden,
  row,
  dim,
  onPick,
  chapter,
  goTo,
}: {
  residual: Matrix;
  output: Matrix;
  hidden: Matrix;
  row: number;
  dim: number;
  onPick: (r: number, c: number) => void;
  chapter: (id: string, frame?: number) => void;
  goTo: (i: number) => void;
}) {
  const [overview, setOverview] = useState(false);
  const terms = [
    { name: "残差流 R", m: residual },
    { name: "更新量 Z₂", m: output },
    { name: "Block 输出", m: hidden },
  ];
  return (
    <div className="ff-summary" data-overview={overview}>
      <div
        className="ff-fold"
        ref={(el) => {
          if (el) el.inert = overview;
        }}
        aria-hidden={overview}
      >
        <div>
          <div className="ff-residual">
            {terms.map((term, i) => (
              <div key={term.name}>
                {i > 0 && <i>{i === 1 ? "+" : "="}</i>}
                <Grid {...term} row={row} col={dim} tone={i ? "output" : "input"} onPick={onPick} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <p key={row + "-" + dim} className="ff-detail">
        「{tokens[row]}」第 {dim + 1} 维　{number(residual[row][dim], 4)} + ({number(output[row][dim], 4)}) ≈{" "}
        {number(hidden[row][dim], 4)}
      </p>
      <div className="ff-tools">
        <button aria-expanded={overview} onClick={() => setOverview((v) => !v)}>
          {overview ? "展开残差矩阵" : "查看完整 Transformer Block"}
        </button>
      </div>
      {overview && (
        <nav className="ff-block" aria-label="完整 Transformer Block">
          {["LayerNorm₁", "因果注意力", "第一次残差连接", "LayerNorm₂", "逐位置 FFN", "第二次残差连接"].map(
            (label, i) => (
              <button
                key={label}
                aria-label={label}
                onClick={() =>
                  i === 1
                    ? chapter("attention")
                    : i < 3
                      ? chapter("block", i === 0 ? 0 : 2)
                      : i === 5
                        ? setOverview(false)
                        : i === 3 ? chapter("layernorm") : goTo(2)
                }
              >
                {label}
              </button>
            ),
          )}
        </nav>
      )}
    </div>
  );
}
