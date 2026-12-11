import { Equation } from "./CourseMath";

export interface LookupPreview {
  position: number;
  tokenPreview: number[][];
  positionPreview: number[][];
  showPosition: boolean;
}

function LookupTable({ title, labels, values, selected }: {
  title: string; labels: string[]; values: number[][]; selected?: number;
}) {
  return <table className="lookup-table">
    <caption>{title}</caption>
    <thead><tr><th scope="col">行</th><th scope="col">d₀</th><th scope="col">d₁</th></tr></thead>
    <tbody>{values.map((row, i) => (
      <tr key={i} data-active={i === selected}>
        <th scope="row">{labels[i]}</th>
        {row.map((n, j) => <td key={j}>{n.toFixed(3)}</td>)}
      </tr>
    ))}</tbody>
  </table>;
}

export function EmbeddingLookup({ lookup }: { lookup: LookupPreview }) {
  return <div className="embedding-lookup">
    <LookupTable title="词表（节选）" labels={["1 · 猫", "2 · 爱", "3 · 吃", "4 · 鱼"]} values={lookup.tokenPreview} selected={0}/>
    <LookupTable title="位置表（节选）" labels={["p = 0", "p = 1", "p = 2", "p = 3"]} values={lookup.positionPreview}
      selected={lookup.showPosition ? lookup.position : undefined}/>
  </div>;
}

const curveSeries = [
  { label: "d_0(p) = \\sin(p)", color: "#41668f" },
  { label: "d_1(p) = \\cos(p)", color: "#41668f" },
  { label: "d_2(p) = \\sin(p/10)", color: "#956638" },
  { label: "d_3(p) = \\cos(p/10)", color: "#956638" },
];

export function PositionCurves({ samples }: { samples: number[][] }) {
  const x = (p: number) => 30 + 324 * p / 12;
  const y = (v: number) => 73 - 53 * v;
  return <figure className="position-curves">
    <svg viewBox="0 0 378 157" role="img" aria-label="位置从 0 到 12，前两对维度的正弦、余弦曲线">
      {[-1, 0, 1].map(v => <g key={v}>
        <line x1={x(0)} x2={x(12)} y1={y(v)} y2={y(v)} stroke="#d9dade"/>
        <text x="23" y={y(v)+4} textAnchor="end">{v}</text>
      </g>)}
      {[0, 3, 6, 9, 12].map(p => <text key={p} x={x(p)} y="148" textAnchor="middle">{p}</text>)}
      <text x="370" y="148">p</text>
      {curveSeries.map((s, j) => <polyline key={s.label} fill="none" stroke={s.color} strokeWidth="2"
        strokeDasharray={j % 2 ? "4 3" : undefined}
        points={samples.map((v, i) => x(12 * i / (samples.length - 1)).toFixed(2) + "," + y(v[j]).toFixed(2)).join(" ")}/>)}
    </svg>
    <figcaption>{curveSeries.map((s, j) => <span key={s.label}><i style={{borderColor:s.color, borderTopStyle:j % 2 ? "dashed" : "solid"}}/><Equation source={s.label}/></span>)}</figcaption>
  </figure>;
}
