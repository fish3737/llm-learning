import { useId, useLayoutEffect, useMemo, useRef, useState, type UIEvent } from "react";
import { Grid, type FeedForwardData } from "./FeedForwardDiagram";
import { QueryPicker, number, type Matrix } from "./CausalMatrix";
import { decode, projectBlock, type DecoderData } from "./vocabularyMath";
import "./vocabulary.css";

const fmt = (n: number) => number(n,4);
const pct = (n: number) => (100*n).toFixed(2)+"%";
const sum = (row: number[]) => row.reduce((a,b)=>a+b,0);

function alignColumns({target, currentTarget}: UIEvent<HTMLDivElement>) {
  if (!(target instanceof HTMLElement) || !target.matches(".ff-scroll") || target.closest("[data-own-columns]")) return;
  const range = target.scrollWidth - target.clientWidth;
  if (range <= 0) return;
  const position = target.scrollLeft / range;
  for (const peer of currentTarget.querySelectorAll<HTMLElement>(".ff-scroll")) {
    if (peer === target || peer.closest("[data-own-columns]")) continue;
    const left = position * (peer.scrollWidth - peer.clientWidth);
    if (Math.abs(peer.scrollLeft - left) > 1) peer.scrollLeft = left;
  }
}

function Ranking({vocab, probs, logits, search = ""}: {
  vocab: string[]; probs: number[]; logits: number[]; search?: string;
}) {
  const sorted = probs.map((p,id)=>({p,id})).sort((a,b)=>b.p-a.p);
  const query = search.trim().toLowerCase();
  const visible = query ? sorted.filter(({id})=>vocab[id].toLowerCase().includes(query) || String(id)===query) : sorted.slice(0,3);
  return <div className="vp-ranking">
    {visible.length>0 ? <table><thead><tr><th>候选 Token</th><th>ID</th><th>Logit</th><th>词表概率</th></tr></thead>
      <tbody>{visible.map(({id,p})=><tr key={id}><th>{vocab[id]}</th><td>{id}</td><td>{fmt(logits[id])}</td>
        <td><i style={{width:pct(p)}}/><span>{pct(p)}</span></td></tr>)}</tbody></table> : <p>词表中没有匹配项。</p>}
    <small>其余 {vocab.length-visible.length} 个候选合计 {pct(Math.max(0,1-sum(visible.map(v=>v.p))))}</small>
  </div>;
}

function Generation({data, original}: {data: DecoderData; original: FeedForwardData}) {
  const seed=data.ids.slice(0,3);
  const [ids,setIds]=useState(seed);
  const run=useMemo(()=>decode(ids,data,original),[ids,data,original]);
  const words=run.context.map(id=>data.vocab[id]);
  const last=words.length-1, p=run.probs[last], best=p.indexOf(Math.max(...p));
  return <div className="vp-generation">
    <div className="vp-sequence" aria-label="已生成序列">{ids.map((id,i)=><span key={i} data-new={i>=seed.length}>{data.vocab[id]}</span>)}</div>
    <p>本轮输入「{words.join(" ")}」。模型最多接收 {data.position.length} 个 Token，超出后取最近的 {data.position.length} 个重新计算。</p>
    <div className="vp-pair vp-last"><Grid name="本轮隐藏矩阵 H" m={run.h} rowNames={words} row={last}/>
      <Grid name="本轮 Logits" m={run.logits} rowNames={words} columnNames={data.vocab} row={last} tone="output"/></div>
    <h4>最后一个位置「{words[last]}」的预测</h4>
    <Ranking vocab={data.vocab} probs={p} logits={run.logits[last]}/>
    <p className="ff-detail" aria-live="polite">贪心选择「{data.vocab[best]}」，概率 {pct(p[best])}。</p>
    <div className="ff-tools"><button onClick={()=>setIds([...ids,best])}>生成下一个 Token</button>
      <button disabled={ids.length===seed.length} onClick={()=>setIds(seed)}>重新开始</button></div>
  </div>;
}

function Arrowhead({id}: {id: string}) {
  return <defs><marker id={id} viewBox="0 0 8 8" refX="7" refY="4"
    markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
    <path d="M1 1 L7 4 L1 7" fill="none" stroke="#687e9e" strokeWidth="1.3" strokeLinejoin="round"/>
  </marker></defs>;
}

function Targets({data, probs, row, pick}: {data: DecoderData; probs: Matrix; row: number; pick: (r: number) => void}) {
  const arrow = useId();
  const slots = data.ids.length + 1;
  const center = (i: number) => ((i + 0.5) / slots * 100) + "%";
  return <div className="vp-targets">
    <div className="ff-scroll" tabIndex={0} aria-label="输入位置和下一字的对应关系">
      <table aria-label="输入位置与预测目标">
        <colgroup><col className="vp-row-label"/><col span={slots}/></colgroup>
        <thead><tr><th scope="row">输入位置</th>{data.ids.map((id,r) =>
          <td key={r}><button aria-pressed={r === row} onClick={() => pick(r)}>{data.vocab[id]}</button></td>
        )}<td/></tr></thead>
        <tbody>
          <tr><th scope="row">词表分布</th>{probs.map((dist,r) =>
            <td key={r} data-focus={r === row}><div className="vp-spark" aria-label={data.vocab[data.ids[r]] + "位置的词表分布"}>
              {dist.map((p,id) => <i key={id} title={data.vocab[id] + " " + pct(p)} style={{height:pct(p)}}/>)}
            </div></td>
          )}<td/></tr>
          <tr aria-hidden="true"><td/><td colSpan={slots} className="vp-target-links">
            <svg><Arrowhead id={arrow}/>{data.ids.map((_,r) =>
              <line key={r} x1={center(r)} x2={center(r + 1)} y1="2" y2="95%"
                data-focus={r === row} markerEnd={`url(#${arrow})`}/>
            )}</svg>
          </td></tr>
          <tr><th scope="row">下一字</th><td/>{data.targets.map((id,r) =>
            <td key={r}><span className="vp-target-word" data-focus={r === row}>{data.vocab[id]}</span></td>
          )}</tr>
        </tbody>
      </table>
    </div>
    <p className="ff-detail">读到「{data.ids.slice(0,row+1).map(id=>data.vocab[id]).join("")}」时，真实的下一字是「{data.vocab[data.targets[row]]}」，模型给它的概率是 {pct(probs[row][data.targets[row]])}。</p>
  </div>;
}

type FlowStep = [label: string, dimensions: string, visit: () => void];

function ForwardRoute({steps}: {steps: FlowStep[]}) {
  const board = useRef<HTMLDivElement>(null);
  const arrow = useId();
  const [paths,setPaths] = useState<string[]>([]);

  useLayoutEffect(() => {
    const el = board.current;
    if (!el) return;
    const nodes = Array.from(el.querySelectorAll("li"));
    const connect = () => {
      const bounds = el.getBoundingClientRect();
      const boxes = nodes.map(node => {
        const rect = node.getBoundingClientRect();
        const left = rect.left - bounds.left, top = rect.top - bounds.top;
        return {left, top, right:left + rect.width, bottom:top + rect.height,
          cx:left + rect.width / 2, cy:top + rect.height / 2};
      });
      const lines = boxes.slice(1).map((to,i) => {
        const from = boxes[i];
        if (Math.abs(from.cy - to.cy) < 1) {
          const rightward = from.cx < to.cx;
          return `M${rightward ? from.right : from.left} ${from.cy} H${rightward ? to.left : to.right}`;
        }
        return `M${from.cx} ${from.bottom} L${to.cx} ${to.top}`;
      });
      const first = boxes[0], last = boxes[boxes.length - 1];
      lines.push(`M${last.cx} ${last.bottom} V${bounds.height - 2} H2 V${first.cy} H${first.left}`);
      setPaths(lines);
    };
    connect();
    const observer = new ResizeObserver(connect);
    observer.observe(el);
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [steps.length]);

  return <nav aria-label="Transformer 前向传播流程">
    <div className="vp-route-map" ref={board}>
      <ol className="vp-flow">{steps.map(([label,dims,visit]) =>
        <li key={label}><button onClick={visit}><span>{label}</span><small>{dims}</small></button></li>
      )}</ol>
      <svg className="vp-route-links" aria-hidden="true"><Arrowhead id={arrow}/>{paths.map((path,i) =>
        <path key={i} d={path} markerEnd={`url(#${arrow})`} className={i===steps.length-1 ? "vp-feedback" : undefined}/>
      )}</svg>
    </div>
    <p className="vp-loop">把选出的 Token 追加到输入序列，再做一次前向传播</p>
  </nav>;
}

type Props={data:DecoderData;ffn:FeedForwardData;original:FeedForwardData;stage:number;attention:Matrix;
  goTo:(stage:number)=>void;chapter:(id:string,frame?:number)=>void};
export function VocabularyDiagram({data,ffn,original,stage,attention,goTo,chapter}:Props) {
  const [row,setRow]=useState(2), [candidate,setCandidate]=useState(data.targets[2]),[query,setQuery]=useState("");
  const run=useMemo(()=>projectBlock(data,ffn),[data,ffn]);
  const {vocab,readout}=data, {h,logits,probs}=run;
  const words=data.ids.map(id=>vocab[id]), width=h[0].length;
  function pick(r:number,c:number){setRow(r);setCandidate(c);}
  const equation = stage === 1 || stage === 2;
  const hGrid=<Grid name="隐藏矩阵 H" m={h} row={row} sweep="row"/>;
  const wGrid=<Grid name="投影权重 W" operator={equation ? "×" : undefined} axes="feature" m={readout.weight} col={candidate} columnNames={vocab} sweep="column" tone="weight"/>;
  const bGrid=<Grid name="偏置 b" operator="+" axes="bias" m={[readout.bias]} col={candidate} columnNames={vocab} tone="activation"/>;
  const zGrid=<div key={stage===2 ? row+"-"+candidate : "z"} className="vp-z"><Grid name="Logits Z" operator={equation ? "=" : undefined} m={logits} row={row} col={candidate} columnNames={vocab} tone="output" onPick={pick}/></div>;
  const exp=logits[row].map(z=>Math.exp(z-Math.max(...logits[row])));
  const comparisons=[
    {labels:words, values:attention[row], title:"注意力 · 从哪些位置取信息"},
    {labels:vocab, values:probs[row], title:"词表预测 · 下一个 Token 是谁"},
  ];
  const shape=words.length+" × "+width, vshape=words.length+" × "+vocab.length;
  const flow: FlowStep[]=[
    ["输入文本",words.join(""),()=>chapter("embedding")],["按字分词",words.length+" 个 ID",()=>chapter("embedding")],
    ["词元与位置嵌入",shape,()=>chapter("embedding",2)],["Transformer Block",shape,()=>chapter("attention")],
    ["最终 LayerNorm",shape,()=>goTo(0)],["词表投影",width+" × "+vocab.length,()=>goTo(1)],
    ["Logits",vshape,()=>goTo(2)],["词表 Softmax",vshape,()=>goTo(3)],["下一个 Token","最后一行 → 1 个 ID",()=>goTo(5)]];
  return <section className="causal-diagram ff-diagram vp-diagram" aria-label="词表投影交互图" data-stage={stage+1}>
    {stage<4 && <QueryPicker label="输入位置" query={row} onPick={setRow}/>}
    <div className="vp-stage" key={stage}>
    {stage===0 && <>
      <div className="vp-pair" onScrollCapture={alignColumns}><Grid name="Block 的输出" m={run.block} row={row}/>
        {hGrid}</div>
      <small className="vp-note">经过最终 LayerNorm，每行保留 {width} 个隐藏特征。</small>
      <p>如何将一个 {width} 维的向量转换成对整个词表的预测？</p>
      <div className="vp-pair vp-arrive">{wGrid}<figure><figcaption>模型词表 · {vocab.length} 个候选</figcaption>
        <div className="vp-vocab">{vocab.map((word,id)=><span key={id}><small>ID {id}</small>{word}</span>)}</div></figure></div>
    </>}
    {(stage===1 || stage===2) && <>
      <p className="vp-equation">H × W + b = Z</p>
      <div className="vp-product" onScrollCapture={alignColumns}><div data-own-columns>{hGrid}</div>{wGrid}{bGrid}{zGrid}</div>
      {stage===1 ? <p className="ff-detail">第 {candidate+1} 列对应「{vocab[candidate]}」。它的偏置 {fmt(readout.bias[candidate])} 广播到全部 {words.length} 行。PyTorch 按候选 Token 存储权重，图中的 W 是 readout.weight 的转置。</p>
      : <div className="vp-calc" key={row+"-"+candidate}><h4>「{words[row]}」位置给「{vocab[candidate]}」的分数</h4>
        <div className="vp-terms">{h[row].map((n,c)=><span key={c} style={{animationDelay:60*c+"ms"}}>
          <small>第 {c+1} 维</small>{fmt(n)} × {fmt(readout.weight[c][candidate])}<b>{fmt(n*readout.weight[c][candidate])}</b></span>)}</div>
        <p className="ff-detail vp-score">{h[row].map((n,c)=>fmt(n*readout.weight[c][candidate])).join(" + ")} + ({fmt(readout.bias[candidate])} 偏置) ≈ <strong>{fmt(logits[row][candidate])}</strong></p></div>}
    </>}
    {stage===3 && <>
      <div className="vp-pair" onScrollCapture={alignColumns}>{zGrid}<Grid name="词表概率 P" m={probs} columnNames={vocab} row={row} col={candidate} onPick={pick} places={4} tone="weight"/></div>
      <figure key={row} className="vp-arrive"><figcaption>「{words[row]}」这一行的指数值 · exp(z − 行最大值)</figcaption>
        <div className="vp-strip">{exp.map((e,c)=><span key={c}>{vocab[c]}<small>{fmt(e)}</small></span>)}</div></figure>
      <p className="ff-detail" key={row+"-"+candidate}>「{words[row]}」→「{vocab[candidate]}」　exp({fmt(logits[row][candidate])} − {fmt(Math.max(...logits[row]))}) / {fmt(sum(exp))} ≈ {pct(probs[row][candidate])}。计算时整行减去最大值，分母包含全部 {vocab.length} 项。</p>
      <label className="vp-search">查询词表 <input type="search" placeholder="Token 或 ID" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <Ranking vocab={vocab} logits={logits[row]} probs={probs[row]} search={query}/>
      <div className="vp-pair">{comparisons.map(({labels,values,title})=>
        <figure key={title}><figcaption>{title}</figcaption><div className="vp-strip">{labels.map((label,i)=><span key={i} style={{backgroundColor:"rgba(104,124,169,"+(0.08+.55*values[i])+")"}}>{label}<small>{pct(values[i])}</small></span>)}</div></figure>)}</div>
    </>}
    {stage===4 && <Targets data={data} probs={probs} row={row} pick={setRow}/>}
    {stage===5 && <Generation data={data} original={original}/>}
    {stage===6 && <ForwardRoute steps={flow}/>}
    </div>
  </section>;
}
