import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { AttentionTensors } from "./AttentionDiagram";
import { MaskFill, QueryPicker, TensorTable, Vector, number, tokens, type Matrix } from "./CausalMatrix";
import { CausalMatrixProduct } from "./CausalMatrixProduct";
import "./causal-diagram.css";

const features = ["1", "2", "3", "4"];
const motionQuery = "(prefers-reduced-motion: reduce)";

function watchMotion(change: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

function dot(a: number[], b: number[]) {
  return a.reduce((sum, value, i) => sum + value * b[i], 0);
}

function softmax(scores: number[]) {
  const max = Math.max(...scores);
  const exps = scores.map(s => Math.exp(s - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(value => value / sum);
}

function causalExample(tensors: AttentionTensors) {
  const q = tensors.Q[0], k = tensors.K[0], v = tensors.V[0];
  const dots = q.map(query => k.map(key => dot(query, key)));
  const scores = tensors.scores[0];
  const mask = scores.map((row, i) => row.map((_, j) => j <= i ? 0 : -Infinity));
  const masked = scores.map((row, i) => row.map((score, j) => score + mask[i][j]));
  return { q, k, v, dots, scores, mask, masked };
}
type Example = ReturnType<typeof causalExample>;
type QueryProps = { data: Example; query: number };

function Connections({ query, masked, ghost = false }: { query: number; masked: boolean; ghost?: boolean }) {
  const origin = (query + 0.5) * 100;
  return <div className="causal-connections" aria-hidden={ghost || undefined}>
    <svg className="causal-links" viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true">
      {tokens.map((word, j) => {
        const x = (j + 0.5) * 100;
        return <path key={word} d={'M ' + origin + ' 0 C ' + origin + ' 24 ' + x + ' 40 ' + x + ' 64'}
          style={{ transformOrigin: origin / 4 + "% 0" }} className={j > query ? "future" : ""} data-cut={masked && j > query}/>;
      })}
    </svg>
    <div className="causal-key-row">{tokens.map((word, j) =>
      <span className="causal-key" data-dimmed={masked && j > query} key={word}>{word}</span>)}</div>
    <div className="causal-axis">Key / Value</div>
  </div>;
}

function Visibility({ query }: { query: number }) {
  const [masked, setMasked] = useState(false);
  const future = tokens.slice(query + 1);
  return <>
    <Connections query={query} masked={masked}/>
    <div className="causal-switch" role="group" aria-label="注意力类型">
      <button type="button" aria-pressed={!masked} onClick={() => setMasked(false)}>普通自注意力</button>
      <button type="button" aria-pressed={masked} onClick={() => setMasked(true)}>因果注意力</button>
    </div>
    <p className="causal-readout" data-danger={!masked && future.length > 0} aria-live="polite">
      {!masked && future.length > 0
        ? <><strong>未来信息泄露</strong>「{tokens[query]}」能看到后面的「{future.join("、")}」。</>
        : <>「{tokens[query]}」的可见范围为「{tokens.slice(0, query + 1).join("、")}」。</>}
    </p>
  </>;
}

function MaskFormation({ data, query, reduced }: QueryProps & { reduced: boolean }) {
  const scene = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (reduced || !scene.current) return;
    const origin = scene.current.querySelectorAll(".causal-key");
    const cells = scene.current.querySelectorAll<HTMLElement>('tr[data-selected="true"] .causal-cell');
    const flights = Array.from(cells, (cell, j) => {
      const a = origin[j].getBoundingClientRect(), b = cell.getBoundingClientRect();
      const dx = a.x + a.width / 2 - b.x - b.width / 2;
      const dy = a.y + a.height / 2 - b.y - b.height / 2;
      return cell.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.76)', opacity: 0 },
        { opacity: 1, offset: .4 },
        { transform: "translate(0,0) scale(1)", opacity: 1 }
      ], { duration: 590, delay: 160 + j * 45, fill: "backwards", easing: "ease-out" });
    });
    return () => flights.forEach(flight => flight.cancel());
  }, [query, reduced]);
  return <>
    <div ref={scene} className="causal-formation">
      <div className="causal-ghost"><Connections query={query} masked ghost/></div>
      <TensorTable title="加性掩码 M" values={data.mask} query={query} kind="mask"/>
    </div>
    <div className="causal-legend"><span className="allowed">0　允许关注</span><span className="blocked">−∞　禁止关注</span></div>
    <p className="causal-readout" aria-live="polite">「{tokens[query]}」可以关注「{tokens.slice(0, query + 1).join("、")}」。</p>
  </>;
}

function DotProducts({ data, query, reduced }: QueryProps & { reduced: boolean }) {
  const [manual, setManual] = useState<"dot" | "scaled" | null>(null);
  const [tick, setTick] = useState(0);
  const count = tokens.length;
  useEffect(() => {
    if (reduced || manual) return;
    const timers = Array.from({ length: count + 1 }, (_, i) =>
      window.setTimeout(() => setTick(i + 1), i === count ? count * 430 + 740 : 180 + i * 430));
    return () => timers.forEach(window.clearTimeout);
  }, [count, reduced, manual]);
  const shown = manual || reduced ? count : Math.min(tick, count);
  const scaled = manual ? manual === "scaled" : reduced || tick > count;
  const col = Math.max(0, shown - 1);
  return <>
    <div className="causal-pair causal-inputs">
      <TensorTable title="Query · Q" values={data.q} query={query} columns={features} corner="字╲维"/>
      <TensorTable title="Key · K" values={data.k} query={col} columns={features} corner="字╲维"/>
    </div>
    <p className="causal-calculation"><b>q「{tokens[query]}」· k「{tokens[col]}」</b>
      <span>{data.q[query].map((v, d) => '(' + number(v) + ' × ' + number(data.k[col][d]) + ')').join(" + ")} ≈ {number(data.dots[query][col])}</span></p>
    <div className="causal-switch" role="group" aria-label="分数视图">
      <button type="button" aria-pressed={!scaled} onClick={() => setManual("dot")}>点积 QKᵀ</button>
      <button type="button" aria-pressed={scaled} onClick={() => setManual("scaled")}>缩放 ÷ √4</button>
    </div>
    <TensorTable key={scaled ? "scaled" : "dot"} title={scaled ? "缩放后的分数 · QKᵀ ÷ 2" : "点积分数 · QKᵀ"} values={scaled ? data.scores : data.dots}
      query={query} reveal={shown} highlightColumn={scaled ? undefined : col} animateScale={scaled}/>
  </>;
}

function ApplyMask({ data, query }: QueryProps) {
  return <>
    <div className="causal-operation causal-three">
      <TensorTable title="缩放后的分数 S" values={data.scores} query={query}/>
      <span aria-hidden="true" className="causal-operator">+</span>
      <TensorTable title="加性掩码 M" values={data.mask} query={query} kind="mask"/>
      <span aria-hidden="true" className="causal-operator">=</span>
      <TensorTable title="掩码之后 S + M" values={data.masked} before={data.scores} query={query}/>
    </div>
    <div className="causal-row-pair">
      <p><span>「{tokens[query]}」原始分数</span><Vector values={data.scores[query]}/></p>
      <p><span>「{tokens[query]}」掩码之后</span><Vector values={data.masked[query]}/></p>
    </div>
  </>;
}

function Normalize({ masked, weights, zero, query }: { masked: Matrix; weights: Matrix; zero: boolean; query: number }) {
  const row = weights[query];
  return <>
    <div className="causal-operation causal-two">
      <TensorTable title="填充后的分数" values={masked} query={query}/>
      <span className="causal-operator causal-softmax">Softmax</span>
      <TensorTable key={String(zero)} title="注意力权重 A" values={weights} before={masked} query={query} kind="weights" places={4} zeroExperiment={zero}/>
    </div>
    <div className="causal-bars" aria-label={'「' + tokens[query] + '」的四个注意力权重'}>
      <div className="causal-bars-heading"><strong>「{tokens[query]}」给各位置的权重</strong><span>行和 = {row.reduce((a,b) => a+b, 0).toFixed(4)}</span></div>
      {row.map((w,j) => <div className="causal-bar" key={tokens[j]} data-future={j > query && zero}>
        <span>{tokens[j]}</span><span className="causal-track" aria-hidden="true"><i style={{width: w * 100 + "%"}}/></span><span>{number(w,4)}</span>
      </div>)}
    </div>
    <p className="causal-readout" aria-live="polite">{query === tokens.length - 1 ? "「鱼」在句末，这一行没有未来位置，两种填充值给出相同的权重。"
      : zero ? '填 0 时，未来位置「' + tokens.slice(query + 1).join("、") + '」共分走 ' + (100 * row.slice(query + 1).reduce((a,b) => a+b,0)).toFixed(1) + '% 的权重。'
      : '填 −∞ 时，未来位置「' + tokens.slice(query + 1).join("、") + '」的权重为 0。'}</p>
  </>;
}

export function CausalDiagram({ index, tensors }: { index: number; tensors: AttentionTensors }) {
  const [query, setQuery] = useState(2);
  const reduced = useSyncExternalStore(watchMotion, () => window.matchMedia(motionQuery).matches, () => true);
  const data = useMemo(() => causalExample(tensors), [tensors]);
  const [zero, setZero] = useState(false);
  const masked = useMemo(() => zero
    ? data.scores.map((row, i) => row.map((score, j) => j > i ? 0 : score))
    : data.masked, [data, zero]);
  const weights = useMemo(() => masked.map(softmax), [masked]);
  const props = { data, query };
  return <section className="causal-diagram" aria-label="因果注意力交互图" data-stage={index+1} data-query={tokens[query]}>
    {index < 5 && <QueryPicker query={query} onPick={setQuery}/>}
    {index === 4 && <MaskFill zero={zero} setZero={setZero}/>}
    {index === 0 && <Visibility query={query}/>}
    {index === 1 && <MaskFormation key={query} {...props} reduced={reduced}/>}
    {index === 2 && <DotProducts key={query} {...props} reduced={reduced}/>}
    {index === 3 && <ApplyMask {...props}/>}
    {index === 4 && <Normalize masked={masked} weights={weights} zero={zero} query={query}/>}
    {index === 5 && <CausalMatrixProduct weights={weights} v={data.v} query={query} onQuery={setQuery}
      zero={zero} setZero={setZero} reduced={reduced}/>}
  </section>;
}
