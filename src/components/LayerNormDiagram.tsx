import { useState, type CSSProperties } from "react";
import { Grid } from "./FeedForwardDiagram";
import { QueryPicker, tokens, number, type Matrix } from "./CausalMatrix";
import { layerNorm, rowMoments, type NormInputs } from "./layerNormMath";
import "./layernorm.css";

type Props = {
  stage: number;
  inputs: NormInputs;
  rows: ReturnType<typeof layerNorm>;
  output: Matrix;
  original: NormInputs;
  onChange: (input: NormInputs | null) => void;
  enterFFN: () => void;
};
const show = (x: number) => number(x, 4);
const sumText = (values: number[]) => values.map((x, i) => i && x < 0 ? "(" + show(x) + ")" : show(x)).join(" + ");

function FeatureRows({ vectors, col, pick }: {
  vectors: [string, number[]][]; col?: number; pick?: (c: number) => void;
}) {
  return <div className="ff-scroll ln-features" tabIndex={0}><table>
    <thead><tr><th>特征</th>{vectors[0][1].map((_, c) => <th key={c}>{c + 1}</th>)}</tr></thead>
    <tbody>{vectors.map(([label, values]) => <tr key={label}><th scope="row">{label}</th>
      {values.map((v,c) => <td key={c} data-focus={col === c} data-value={v}>
        {pick ? <button aria-label={label + " 第" + (c + 1) + "维"} onClick={() => pick(c)}>{show(v)}</button> : show(v)}
      </td>)}</tr>)}</tbody>
  </table></div>;
}

// Both distributions share one axis so that translation and scaling remain visible.
function Distribution({ from, to, labels, band = false }: {
  from: number[]; to?: number[]; labels: string[]; band?: boolean;
}) {
  const series = to ? [from, to] : [from];
  const stats = series.map(rowMoments);
  const limit = Math.max(1, ...series.flat().map(Math.abs), ...stats.map(s => Math.abs(s.mean) + Math.sqrt(s.variance))) * 1.12;
  const x = (v: number) => 246 + 209 * v / limit;
  return <div className="ln-distributions">{series.map((values, i) => {
    const {mean, variance} = stats[i], sd = Math.sqrt(variance);
    const dot = (c: number) => 41 - (c % 3) * 6;
    return <figure key={labels[i]}><figcaption>{labels[i]} <small>μ = {show(mean)}　σ² = {show(variance)}</small></figcaption>
      <svg viewBox="0 0 492 74" role="img" aria-label={labels[i] + "的特征分布"}>
        {band && <rect x={x(mean-sd)} y="18" width={x(mean+sd)-x(mean-sd)} height="25" rx="4" fill="#e6e1f3"/>}
        <path d="M37 45 H455" stroke="#8792a5"/><path d="M246 12 V49" stroke="#b6bdca" strokeDasharray="2 3"/>
        {values.map((v,c) => <circle key={c} cx={x(v)} cy={dot(c)} r="4" fill={i ? "#80669f" : "#53769f"}>
          <title>第 {c+1} 维　{show(v)}</title>
          {i === 1 && <animate attributeName="cx" from={x(from[c])} to={x(v)} dur=".7s"/>}
        </circle>)}
        <path d={`M${x(mean)} 18 v28`} stroke="#a46b34" strokeWidth="2">
          {i === 1 && <animateTransform attributeName="transform" type="translate" from={(x(stats[0].mean)-x(mean))+" 0"} to="0 0" dur=".7s"/>}
        </path>
        <g fill="#536073" fontSize="12" textAnchor="middle"><text x="37" y="65">{number(-limit,2)}</text><text x="246" y="65">0</text><text x="455" y="65">{number(limit,2)}</text></g>
      </svg>{band && <small>阴影范围 μ ± σ　[{show(mean-sd)}, {show(mean+sd)}]</small>}
    </figure>;
  })}</div>;
}

function NumericField({label, value, change}: {label: string; value: number; change: (n: number) => void}) {
  return <label>{label} <input type="number" aria-label={label} step="any" min={-1e30} max={1e30} defaultValue={value}
    onChange={e => { const n = e.currentTarget.valueAsNumber; if (Number.isFinite(n) && Math.abs(n) <= 1e30) change(n); }}
    onBlur={e => { e.currentTarget.value = String(value); }}/></label>;
}

export function LayerNormDiagram({stage, inputs, rows, output, original, onChange, enterFFN}: Props) {
  const [token, selectToken] = useState(2);
  const [col, selectCol] = useState(0);
  const [revision, bump] = useState(0);
  const row = stage === 5 ? 2 : token;
  const x = inputs.residual, v = x[row], stat = rows[row];
  const centered = rows.map(r => r.centered);
  const normalized = rows.map(r => r.standardized);
  const pick = (r: number,c: number) => {selectToken(r); selectCol(c);};
  const reset = () => {onChange(null); bump(n => n+1);};
  function editParameter(key: "gamma" | "beta", n: number) {
    onChange({...inputs, [key]: inputs[key].map((old,i) => i === col ? n : old)});
  }
  function editInput(n: number) {
    onChange({...inputs, residual: x.map((values,r) => r === 2 ? values.map((old,c) => c === col ? n : old) : values)});
  }
  const baseline = stage === 5 ? layerNorm({...inputs, residual: original.residual}) : [];
  const selecting = <label>特征 <select value={col} onChange={e => selectCol(Number(e.target.value))}>
    {v.map((_,c) => <option key={c} value={c}>第 {c+1} 维</option>)}
  </select></label>;
  const feature = "「"+tokens[row]+"」第 "+(col+1)+" 维";
  return <section className="causal-diagram ff-diagram ln-diagram" aria-label="层归一化交互图" data-stage={stage+1}>
    {stage < 5 && <QueryPicker label="Token" query={row} onPick={selectToken}/>}
    <div className="ln-stage" key={stage}>
    {stage === 0 && <div className="ln-scope">
      <Grid name="残差输入 X" m={x} row={row} sweep="row" onPick={pick}/>
      <figure><figcaption>逐行统计</figcaption><table className="ln-stats"><thead><tr><th>字</th><th>均值 μ</th><th>方差 σ²</th></tr></thead>
      <tbody>{rows.map((s,r) => <tr key={r} data-focus={r === row} style={{"--delay": r*120+"ms"} as CSSProperties}>
        <th><button onClick={() => selectToken(r)}>{tokens[r]}</button></th><td>{show(s.mean)}</td><td>{show(s.variance)}</td></tr>)}</tbody></table></figure>
    </div>}
    {stage === 1 && <>
      <Grid name="残差输入 X" m={x} row={row} onPick={pick}/>
      <p className="ff-detail">「{tokens[row]}」的均值 μ = ({sumText(v)}) / {v.length} ≈ <strong>{show(stat.mean)}</strong></p>
      <FeatureRows vectors={[[tokens[row]+" · 原始向量",v],["中心化向量 x − μ",stat.centered]]}/>
      <Distribution key={row} from={v} to={stat.centered} labels={["原始分布","中心化分布"]}/>
    </>}
    {stage === 2 && <div key={row} className="ln-variance">
      <FeatureRows vectors={[["中心化向量",stat.centered],["偏差平方",stat.squares]]}/>
      <p className="ff-detail">σ² = ({sumText(stat.squares)}) / {v.length} ≈ <strong>{show(stat.variance)}</strong></p>
      <p>标准差 σ ≈ {show(Math.sqrt(stat.variance))}。实际除数 √(σ² + ε) = √({show(stat.variance)} + {inputs.eps}) ≈ <strong>{stat.divisor.toFixed(6)}</strong>。</p>
      <Distribution from={v} labels={[tokens[row]+" · 均值与标准差"]} band/>
    </div>}
    {stage === 3 && <>
      <div className="ln-row-scales" aria-label="各行标准化的除数">{rows.map((s,r) =>
        <span key={r} data-focus={r === row}>{tokens[r]}　÷ {s.divisor.toFixed(6)}</span>)}</div>
      <div className="ln-pair"><Grid name="中心化矩阵" m={centered} row={row} col={col} onPick={pick}/>
        <div key={row} className="ln-fill"><Grid name="标准化矩阵 X̂" m={normalized} row={row} col={col} onPick={pick} tone="weight"/></div></div>
      <p className="ff-detail">{feature}　({show(v[col])} − ({show(stat.mean)})) / √({show(stat.variance)} + {inputs.eps}) ≈ <strong>{show(stat.standardized[col])}</strong></p>
      <Distribution key={row} from={v} to={stat.standardized} labels={["标准化前","标准化后"]}/>
    </>}
    {stage === 4 && <>
      <p className="ln-formula">Y = X̂ ⊙ γ + β</p>
      <div className="ln-affine"><Grid name="标准化矩阵 X̂" m={normalized} row={row} col={col} onPick={pick} tone="weight"/>
        <div className="ln-params"><strong>⊙ γ，再加 β</strong><FeatureRows vectors={[["γ",inputs.gamma],["β",inputs.beta]]} col={col} pick={selectCol}/></div>
        <Grid name="层归一化输出 Y" m={output} col={col} sweep="column" onPick={pick} tone="output"/></div>
      <div className="ff-tools" key={col+"-"+revision}>{selecting}
        <NumericField label="缩放 γ" value={inputs.gamma[col]} change={n => editParameter("gamma",n)}/>
        <NumericField label="平移 β" value={inputs.beta[col]} change={n => editParameter("beta",n)}/>
        <button onClick={() => {onChange({...inputs, gamma: original.gamma, beta: original.beta}); bump(n=>n+1);}}>恢复模型参数</button>
      </div>
      <p className="ff-detail">四行的第 {col+1} 维共用 γ = {show(inputs.gamma[col])}、β = {show(inputs.beta[col])}。{feature}　{show(stat.standardized[col])} × {show(inputs.gamma[col])} + ({show(inputs.beta[col])}) ≈ <strong>{show(output[row][col])}</strong></p>
    </>}
    {stage === 5 && <>
      <div className="ln-pair"><Grid name="残差输入 X" m={x} row={2} col={col} pickRow={2} onPick={(_,c)=>selectCol(c)}/>
        <Grid name="送入 FFN 的矩阵 Y" m={output} row={2} tone="output"/></div>
      <div className="ff-tools" key={col+"-"+revision}>{selecting}
        <NumericField label="「吃」的输入值" value={v[col]} change={editInput}/>
        <button onClick={reset}>恢复模型数值</button>
      </div>
      <p className="ff-detail">「吃」这一行的 μ = {show(stat.mean)}，σ² = {show(stat.variance)}。改变一个输入值会重新计算这两个数，其他三个字仍使用各自的均值和方差。</p>
      <div><b>各行输出的最大变化量</b><div className="ln-row-scales">{baseline.map((base,r) => {
        const delta = Math.max(...base.output.map((n,c) => Math.abs(rows[r].output[c] - n)));
        return <span key={r} data-focus={delta > 0} data-delta={delta}>{tokens[r]}　{show(delta)}</span>;
      })}</div></div>
      <div className="ff-tools"><button onClick={enterFFN}>将当前输出送入前馈网络</button></div>
    </>}
    </div>
  </section>;
}
