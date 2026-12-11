import { Fragment, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { MaskFill, QueryPicker, TensorTable, number, tokens, type Matrix } from "./CausalMatrix";

type ProductProps = {
  weights: Matrix; v: Matrix; query: number; onQuery: (row: number) => void;
  zero: boolean; setZero: (zero: boolean) => void; reduced: boolean;
};

type Playback = {
  column: number;
  filled: Set<number>;
  writing: boolean;
  mode: "cell" | "row" | "matrix";
  paused: boolean;
};

function Entry({ symbol, row, column }: { symbol: string; row: number; column?: number }) {
  return <var>{symbol}<sub>{row + 1}{column === undefined ? "" : column + 1}</sub></var>;
}

function Sum({ weights, query, term }: {
  weights: number[]; query: number; term: (index: number) => ReactNode;
}) {
  return weights.map((weight, k) => <Fragment key={k}>
    {k > 0 && <span className="av-plus"> + </span>}
    <span className="av-term" data-tone={weight === 0 ? "zero" : k > query ? "leak" : undefined}
      style={{ "--term-order": k } as CSSProperties}>{number(weight, 4)} × {term(k)}</span>
  </Fragment>);
}

function Factor({ value }: { value: number }) {
  return value < 0 ? "(" + number(value, 4) + ")" : number(value, 4);
}

function VectorSum({ weights, v, output, query, complete }: {
  weights: number[]; v: Matrix; output: number[]; query: number; complete: boolean;
}) {
  const future = tokens.slice(query + 1);
  const futureWeight = weights.slice(query + 1).reduce((a, b) => a + b, 0);
  return <section className="av-vector" aria-label="Value 向量的加权和">
    <h4>「{tokens[query]}」的整行输出</h4>
    <p className="av-equation"><Entry symbol="O" row={query}/> ≈ <Sum weights={weights} query={query}
      term={k => <var>V<sub>{tokens[k]}</sub></var>}/></p>
    {complete && <div className="av-vector-table"><table className="av-contributions" aria-label="逐维相加得到输出向量">
      <thead><tr><th scope="col">加权后的向量</th>{output.map((_, c) => <th key={c} scope="col">第 {c + 1} 维</th>)}</tr></thead>
      <tbody>{v.map((vector, k) => <tr key={k} data-tone={weights[k] === 0 ? "zero" : k > query ? "leak" : undefined}>
        <th scope="row">{number(weights[k], 4)} × <var>V<sub>{tokens[k]}</sub></var></th>
        {vector.map((value, c) => <td key={c} data-value={weights[k] * value}>{number(weights[k] * value, 4)}</td>)}
      </tr>)}</tbody>
      <tfoot><tr><th scope="row">逐列求和 · <Entry symbol="O" row={query}/></th>
        {output.map((value, c) => <td key={c} data-value={value}>{number(value, 4)}</td>)}</tr></tfoot>
    </table></div>}
    <p className="causal-readout" data-danger={futureWeight > 0}>
      {!future.length ? "「鱼」已经是最后一个字，它可以聚合四个位置的信息。两种填充值得到相同的输出。"
        : futureWeight === 0
          ? <>「{future.join("、")}」的权重为 0。无论未来位置的 Value 取什么值，对「{tokens[query]}」每一维输出的贡献都是 0。</>
          : <>未来位置「{future.join("、")}」分到了 {(100 * futureWeight).toFixed(1)}% 的权重。它们的 Value 也进入了「{tokens[query]}」的输出。</>}
    </p>
  </section>;
}

export function CausalMatrixProduct({ weights, v, query, onQuery, zero, setZero, reduced }: ProductProps) {
  const output = useMemo(() => weights.map(row => v[0].map((_, c) =>
    row.reduce((total, weight, k) => total + weight * v[k][c], 0))), [weights, v]);
  const width = v[0].length, total = output.length * width;
  const columns = v[0].map((_, c) => String(c + 1));
  const [player, setPlayer] = useState<Playback>(() => ({
    column: 0, filled: new Set(), writing: true, mode: "cell", paused: false,
  }));
  const { column, filled, writing, mode, paused } = player;
  const cell = query * width + column;
  const rowComplete = output[query].every((_, c) => filled.has(query * width + c));

  useEffect(() => {
    if (paused || (!writing && mode === "cell")) return;
    const timer = window.setTimeout(() => {
      if (writing) {
        const finished = (mode === "row" && column === width - 1) || cell === total - 1;
        setPlayer(p => ({ ...p, filled: new Set(p.filled).add(cell), writing: false, mode: finished ? "cell" : mode }));
      } else {
        const next = cell + 1;
        onQuery(Math.floor(next / width));
        setPlayer(p => ({ ...p, column: next % width, writing: true }));
      }
    }, writing ? (reduced ? 0 : 640) : (reduced ? 280 : 520));
    return () => window.clearTimeout(timer);
  }, [cell, column, mode, paused, reduced, total, width, writing, onQuery, weights]);

  function focus(row: number, col: number) {
    onQuery(row);
    setPlayer(p => ({ ...p, column: col, writing: true, mode: "cell", paused: false }));
  }

  function nextCell() {
    const next = (cell + 1) % total;
    onQuery(Math.floor(next / width));
    setPlayer(p => ({ ...p, column: next % width, filled: new Set(p.filled).add(cell), writing: true, mode: "cell", paused: false }));
  }

  function playRow() {
    if (mode === "row") {
      setPlayer(p => ({ ...p, paused: !p.paused }));
      return;
    }
    const row = rowComplete ? (query + 1) % output.length : query;
    onQuery(row);
    setPlayer(p => ({
      column: 0, filled: new Set([...p.filled].filter(n => Math.floor(n / width) !== row)),
      writing: true, mode: "row", paused: false,
    }));
  }

  function playMatrix() {
    if (mode === "matrix") {
      setPlayer(p => ({ ...p, paused: !p.paused }));
      return;
    }
    onQuery(0);
    setPlayer({ column: 0, filled: new Set(), writing: true, mode: "matrix", paused: false });
  }

  const row = weights[query];
  const calculation = cell + "-" + zero;
  return <>
    <QueryPicker query={query} onPick={r => focus(r, 0)}/>
    <MaskFill zero={zero} setZero={setZero}/>
    <div className="causal-av" data-playing={paused ? "paused" : mode}>
      <div className="av-heading"><span>第 1 个注意力头</span><strong><var>O</var> = <var>A V</var></strong></div>
      <div className="causal-operation av-matrices">
        <TensorTable key={"a" + calculation} title="注意力权重 A" symbol="weights" values={weights} query={query}
          kind="weights" places={4} zeroExperiment={zero} sweep="row"/>
        <span className="causal-operator">×</span>
        <TensorTable key={"v" + calculation} title="Value 矩阵 V" symbol="v" values={v} columns={columns} corner="字╲维"
          highlightColumn={column} places={4} sweep="column"/>
        <span className="causal-operator">=</span>
        <TensorTable title="注意力输出 O" symbol="output" values={output} query={query} columns={columns} corner="字╲维" highlightColumn={column}
          renderCell={(r, c, value) => {
            const selected = r === query && c === column;
            const visible = filled.has(r * width + c);
            return <button type="button" className="causal-cell av-result" aria-pressed={selected}
              data-filled={visible} aria-label={'计算 O' + (r + 1) + (c + 1) + '，「' + tokens[r] + '」第 ' + (c + 1) + ' 维' + (visible ? '，' + number(value, 4) : '')}
              onClick={() => focus(r, c)}>{visible ? <span>{number(value, 4)}</span> : "·"}</button>;
          }}/>
      </div>
      <div className="av-controls" role="group" aria-label="矩阵乘法演示">
        <button type="button" onClick={nextCell}>计算下一格</button>
        <button type="button" onClick={playRow}>{mode === "row" ? (paused ? "继续本行" : "暂停本行") : rowComplete ? "计算下一行" : "计算本行"}</button>
        <button type="button" onClick={playMatrix}>{mode === "matrix" ? (paused ? "继续播放" : "暂停播放") : filled.size === total ? "重播完整矩阵" : "播放完整矩阵"}</button>
        <span className="av-progress">已填入 {filled.size} / {total}</span>
      </div>
      <section className="av-dot" aria-label="当前单元格的点积">
        <h4><Entry symbol="O" row={query} column={column}/> <span>「{tokens[query]}」的第 {column + 1} 维</span></h4>
        <p>V 的第 {column + 1} 列取出四个字各自 Value 向量的第 {column + 1} 个数。用 A 的第 {query + 1} 行给这四个数加权，相加就得到「{tokens[query]}」输出向量的第 {column + 1} 个数。</p>
        <div key={calculation} className="av-calculation">
          <p className="av-equation"><Entry symbol="O" row={query} column={column}/> ≈ <Sum weights={row} query={query}
            term={k => <Entry symbol="V" row={k} column={column}/>}/></p>
          <p className="av-equation av-numeric">≈ <Sum weights={row} query={query} term={k => <Factor value={v[k][column]}/>}/></p>
          <p className="av-answer">≈ <strong>{number(output[query][column], 4)}</strong></p>
        </div>
      </section>
      <VectorSum weights={row} v={v} output={output[query]} query={query} complete={rowComplete}/>
    </div>
  </>;
}
