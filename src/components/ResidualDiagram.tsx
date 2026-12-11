import { useEffect, useState } from "react";
import { Grid } from "./FeedForwardDiagram";
import { number, QueryPicker, tokens, type Matrix } from "./CausalMatrix";
import { Equation } from "./CourseMath";
import "./residual.css";

type Addition = { x: Matrix; update: Matrix; y: Matrix };
type Colour = "input" | "update" | "sum";

function Wire({ path, tone, reverse = false }: { path: string; tone: Colour; reverse?: boolean }) {
  return (
    <g className={"res-wire " + tone}>
      <path d={path} />
      <circle r="3.2">
        <animateMotion
          path={path}
          dur="2.4s"
          repeatCount="indefinite"
          calcMode="linear"
          keyTimes="0;1"
          keyPoints={reverse ? "1;0" : "0;1"}
        />
      </circle>
    </g>
  );
}
function Box({ x, y, w, label, tone }: { x: number; y: number; w: number; label: string; tone: Colour }) {
  return (
    <g className={"res-node " + tone}>
      <rect x={x} y={y} width={w} height="34" rx="8" />
      <text x={x + w / 2} y={y + 22} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}
function Routes({ skip }: { skip: boolean }) {
  return (
    <svg
      className="res-routes"
      viewBox="0 0 550 152"
      role="img"
      aria-label={skip ? "原始输入和注意力更新量汇合于加法节点" : "输入经归一化和因果注意力得到更新量"}
    >
      <Wire path="M61 92 H91" tone="update" />
      <Wire path="M194 92 H217" tone="update" />
      <Wire path="M327 92 H353" tone="update" />
      {skip && (
        <g className="res-appear">
          <Wire path="M61 92 V35 Q61 26 71 26 H430 Q441 26 441 36 V78" tone="input" />
          <text x="235" y="19" textAnchor="middle">
            恒等路径 · 原样传递 X
          </text>
          <Wire path="M408 92 H431" tone="update" />
          <Wire path="M456 92 H484" tone="sum" />
          <circle cx="442" cy="92" r="14" fill="#f0f5f0" stroke="#789e8a" />
          <text x="442" y="97" textAnchor="middle">
            +
          </text>
          <Box x={484} y={75} w={50} label="Y" tone="sum" />
        </g>
      )}
      <Box x={12} y={75} w={49} label="X" tone="input" />
      <Box x={91} y={75} w={103} label="LayerNorm₁" tone="update" />
      <Box x={217} y={75} w={110} label="因果注意力" tone="update" />
      <Box x={353} y={75} w={55} label="F(X)" tone="update" />
    </svg>
  );
}
function Origin({ x, update, heads, depth }: { x: Matrix; update: Matrix; heads: number; depth: number }) {
  return (
    <>
      <div className="ff-pair">
        <Grid name="原始输入 X" m={x} />
        <Grid name="完整注意力输出 F(X)" m={update} tone="update" />
      </div>
      <p>
        上一节展示了一个头的 {depth} 维输出。这里将 {heads} 个头逐字拼接，经过输出投影，每个字得到{" "}
        {update[0].length} 维更新量。
      </p>
      <div className="res-route-scroll">
        <Routes skip={false} />
      </div>
    </>
  );
}
function AddMatrices({ x, update, y }: Addition) {
  const width = x[0].length,
    total = x.length * width;
  const [cell, setCell] = useState(2 * width),
    [filled, setFilled] = useState<Set<number>>(() => new Set()),
    [mode, setMode] = useState<"cell" | "row" | "all">("cell"),
    [settled, setSettled] = useState(false);
  const r = Math.floor(cell / width),
    c = cell % width;
  useEffect(() => {
    if (settled && mode === "cell") return;
    const timer = window.setTimeout(
      () => {
        if (!settled) {
          setFilled((prev) => new Set(prev).add(cell));
          setSettled(true);
          if (cell === total - 1 || (mode === "row" && c === width - 1)) setMode("cell");
        } else {
          setCell(cell + 1);
          setSettled(false);
        }
      },
      settled ? 320 : 340,
    );
    return () => clearTimeout(timer);
  }, [cell, settled, mode, c, width, total]);
  function focus(row: number, col: number) {
    setMode("cell");
    setCell(row * width + col);
    setSettled(false);
  }
  function playRow() {
    setCell(r * width);
    setSettled(false);
    setFilled((s) => new Set([...s].filter((i) => Math.floor(i / width) !== r)));
    setMode("row");
  }
  return (
    <>
      <QueryPicker label="Token" query={r} onPick={(row) => focus(row, 0)} />
      <div className="res-matrices">
        <Grid places={2} name="输入 X" m={x} row={r} col={c} />
        <i>+</i>
        <Grid places={2} name="更新量 F(X)" m={update} tone="update" row={r} col={c} />
        <i>=</i>
        <Grid
          places={2}
          name="输出 Y"
          m={y}
          tone="sum"
          row={r}
          col={c}
          onPick={focus}
          conceal={(i, j) => !filled.has(i * width + j)}
        />
      </div>
      <div className="ff-tools">
        <button
          onClick={() => {
            setFilled((prev) => new Set(prev).add(cell));
            const n = (cell + 1) % total;
            focus(Math.floor(n / width), n % width);
          }}
        >
          计算下一格
        </button>
        <button onClick={playRow}>计算本行</button>
        <button
          onClick={() => {
            if (mode !== "cell") {
              setMode("cell");
              return;
            }
            setFilled(new Set());
            setSettled(false);
            setCell(0);
            setMode("all");
          }}
        >
          {mode === "cell" ? "计算完整矩阵" : "停止播放"}
        </button>
        <small>
          {filled.size} / {total}
        </small>
      </div>
      <p className="ff-detail" key={cell}>
        「{tokens[r]}」第 {c + 1} 维　{number(x[r][c], 4)} + ({number(update[r][c], 4)}) ≈{" "}
        <strong>{number(y[r][c], 4)}</strong>
      </p>
    </>
  );
}
function TokenVectors({ x, update, y }: Addition) {
  const row = 2;
  return (
    <>
      <Equation source="Y=X+F(X)" display />
      <div className="ff-scroll">
        <table className="res-vectors" aria-label="吃的三个对齐向量">
          <thead>
            <tr>
              <th>「吃」</th>
              {x[row].map((_, j) => (
                <th key={j}>第 {j + 1} 维</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[x[row], update[row], y[row]].map((v, i) => (
              <tr key={i} data-tone={["input", "update", "sum"][i]}>
                <th>{["原始表示 X", "+ 更新量 F(X)", "= 新表示 Y"][i]}</th>
                {v.map((n, j) => (
                  <td key={j} data-value={n}>
                    {number(n, 4)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
function Stack({ reverse }: { reverse: boolean }) {
  return (
    <figure>
      <figcaption>残差连接</figcaption>
      <svg viewBox="0 0 220 282" role="img" aria-label={"残差连接，" + (reverse ? "反向传播" : "前向传播")}>
        <text x="75" y="16" textAnchor="middle">
          {reverse ? "输入梯度 ↑" : "输入 ↓"}
        </text>
        {[0, 1, 2].map((n) => {
          const t = 25 + n * 78;
          return (
            <g key={n}>
              <Wire path={"M75 " + t + " V" + (t + 23)} tone="update" reverse={reverse} />
              <Box x={34} y={t + 23} w={82} label={"变换 F" + ["₁", "₂", "₃"][n]} tone="update" />
              <Wire path={"M75 " + (t + 57) + " V" + (t + 78)} tone="update" reverse={reverse} />
              <Wire path={"M75 " + t + " H154 V" + (t + 70) + " H75"} tone="input" reverse={reverse} />
              <text x="168" y={t + 41}>
                I
              </text>
              <circle cx="75" cy={t + 70} r="8" fill="white" stroke="#86a58a" />
              <text x="75" y={t + 74} textAnchor="middle">
                +
              </text>
            </g>
          );
        })}
        <text x="75" y="274" textAnchor="middle">
          {reverse ? "损失梯度 ↑" : "输出 ↓"}
        </text>
      </svg>
    </figure>
  );
}
function Gradients() {
  const [reverse, setReverse] = useState(false);
  return (
    <>
      <div className="ff-tools">
        {["前向传播", "反向传播"].map((s, i) => (
          <button key={s} aria-pressed={reverse === !!i} onClick={() => setReverse(!!i)}>
            {s}
          </button>
        ))}
      </div>
      <div className="ff-paths res-stacks" key={String(reverse)}>
        <Stack reverse={reverse} />
      </div>
      <p className="res-jacobian">
        <Equation source={"\\frac{\\partial Y}{\\partial X}="} />
        <mark>I</mark>
        <Equation source={"+\\frac{\\partial F(X)}{\\partial X}"} />
      </p>
      <p>
        {reverse
          ? "从下往上看，加法节点将上游梯度传给两条支路。蓝色支路的局部导数是 I，因此即使变换分支的梯度较小，梯度仍有直接传播的路径。"
          : "前向传播时，每层输入沿蓝色旁路到达加法节点，与橙色分支的更新量相加。"}
      </p>
    </>
  );
}
export function ResidualDiagram({
  stage,
  x,
  update,
  y,
  heads,
  depth,
}: Addition & { stage: number; heads: number; depth: number }) {
  return (
    <section
      className="causal-diagram ff-diagram res-diagram"
      aria-label="残差连接交互图"
      data-stage={stage + 1}
    >
      {stage === 0 && <Origin {...{ x, update, heads, depth }} />}
      {stage === 1 && (
        <>
          <Equation source="Y=X+F(X)" display />
          <div className="res-route-scroll">
            <Routes skip />
          </div>
        </>
      )}
      {stage === 2 && <AddMatrices {...{ x, update, y }} />}
      {stage === 3 && <TokenVectors {...{ x, update, y }} />}
      {stage === 4 && <Gradients />}
    </section>
  );
}
