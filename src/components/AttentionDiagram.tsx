import { useLayoutEffect, useRef } from "react";
import "./attention-walk.css";

type Matrix = number[][];
export interface AttentionTensors {
  x: Matrix;
  Q: Matrix[];
  K: Matrix[];
  V: Matrix[];
  scores: Matrix[];
  attn_weights: Matrix[];
  attn_output: Matrix[];
  merged: Matrix;
  output: Matrix;
}
export type AttentionPhase = "setup" | "project" | "split-view" | "split-transpose" | "scores"
  | "weights" | "values" | "align" | "merge" | "output" | "return";

type CellTest = (row: number, column: number) => boolean;
interface MatrixOptions {
  rows?: string[];
  cols?: string[];
  bands?: boolean;
  symbolic?: boolean;
  detail?: boolean;
  corner?: string;
  hotCol?: number;
  hotRow?: number;
  hue?: string | ((row: number, column: number) => string);
  point?: CellTest;
  active?: CellTest;
  show?: CellTest;
  short?: (value: number) => string;
  stamp?: (row: number, column: number) => string;
  track?: (column: number) => number;
}

const words = ['猫', '爱', '吃', '鱼'];
const features = (n: number) => Array.from({length:n}, (_,i) => String(i+1));
const decimal = (n: number, places=3) => n.toFixed(places).replace('-', '−');
const rowOfFish = (r: number) => r === 3;
const firstFeature = (_r: number, c: number) => c === 0;
const firstFishFeature = (r: number, c: number) => r === 3 && c === 0;
const fromHeads = (tensor: Matrix[]) => words.map((_,r) => tensor[0][r].concat(tensor[1][r]));
const transpose = (matrix: Matrix) => matrix[0].map((_, c) => matrix.map(row => row[c]));
function element<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function group(cls: string, ...children: Node[]) {
  const e = element('div', cls);
  e.append(...children);
  return e;
}
function plate(title: string, shape: string, contents: HTMLElement) {
  const node = element('section','plate');
  node.setAttribute('aria-label',title + (shape ? ' ' + shape : ''));
  node.append(element('div','plate-title',title));
  if (shape) node.append(element('div','shape text-small',shape));
  node.append(group('plate-body',contents));
  return node;
}
function mini(title: string, content: HTMLElement, hue?: string) {
  const header = element('div','mini-name text-small',title);
  if (hue) header.prepend(element('i','sw ' + hue));
  return group('mini',header,content);
}
function drawPath(parent: SVGElement, d: string) {
  const node = document.createElementNS('http://www.w3.org/2000/svg','path');
  node.setAttribute('d',d); node.setAttribute('fill','none'); node.setAttribute('stroke','var(--wire)');
  node.setAttribute('stroke-width','1.35'); node.setAttribute('stroke-linecap','round');
  node.setAttribute('stroke-linejoin','round'); node.setAttribute('vector-effect','non-scaling-stroke');
  parent.append(node);
}
function diagramSVG(cls: string, w: number, h: number) {
  const node = document.createElementNS('http://www.w3.org/2000/svg','svg');
  node.setAttribute('class',cls); node.setAttribute('viewBox','0 0 '+w+' '+h);
  node.setAttribute('aria-hidden','true'); return node;
}
function arrow() {
  const node = element('div','op');
  const across = diagramSVG('across',26,24), down = diagramSVG('down',26,24);
  drawPath(across,'M2 12H24 M18 7L24 12L18 17');
  drawPath(down,'M13 1V22 M8 16L13 22L18 16');
  node.append(across,down); node.setAttribute('aria-hidden','true');
  return node;
}
function matrix(label: string, values: Matrix, opts: MatrixOptions = {}) {
  const rows = opts.rows || words, cols = opts.cols || features(values[0].length);
  const wrap = element('div','tensor');
  const table = element('table','matrix text-small compact-numbers' + (opts.detail ? ' eight-values' : ''));
  table.setAttribute('aria-label',label);
  const colgroup = document.createElement('colgroup');
  for (let i = 0; i <= cols.length; i++) colgroup.append(document.createElement('col'));
  table.append(colgroup);
  const head = table.createTHead();
  if (opts.bands) {
    const band = head.insertRow();
    band.append(document.createElement('th'));
    ['头 1','头 2'].forEach((name,h) => {
      const th = element('th','band',name);
      th.scope = 'colgroup'; th.colSpan = 4;
      th.prepend(element('i','sw ' + (h ? 'two' : 'one')));
      band.append(th);
    });
  }
  const hdr = head.insertRow();
  hdr.append(element('th','axis',opts.symbolic ? '' : (opts.corner || '维')));
  cols.forEach((col,c) => {
    const hot = opts.hotCol === c ? 'hot' : '';
    const cell = element('th',hot + (opts.bands && c === 4 ? ' cut' : ''),opts.symbolic ? '' : col);
    cell.scope = 'col'; cell.setAttribute('aria-label',String(col)); hdr.append(cell);
  });
  if (opts.symbolic) hdr.hidden = true;
  const body = table.createTBody();
  values.forEach((row,r) => {
    const tr = body.insertRow();
    const h = element('th','row-name' + ((opts.hotRow ?? 3) === r ? ' hot' : ''),rows[r]);
    h.scope = 'row'; tr.append(h);
    row.forEach((n,c) => {
      const hue = typeof opts.hue === 'function' ? opts.hue(r,c) : (opts.hue || '');
      const point = opts.point?.(r,c), active = opts.active?.(r,c);
      const cell = tr.insertCell();
      cell.dataset.coord = r+','+c; cell.dataset.value = String(n);
      cell.setAttribute('aria-label',rows[r]+'，'+cols[c]+'，'+decimal(n));
      if (opts.bands && c === 4) cell.className = 'cut';
      const mark = element('div','sq ' + hue + (point ? ' point' : active ? ' line' : ' surround'));
      if (opts.show?.(r,c)) {
        mark.append(element('span','long-val',decimal(n)),
          element('span','short-val',opts.short ? opts.short(n) : decimal(n,2)));
      } else if (opts.stamp?.(r,c)) {
        mark.append(element('span','stamp',opts.stamp(r,c)));
      }
      if (r === 3 && opts.track) mark.dataset.track = String(opts.track(c));
      cell.append(mark);
    });
  });
  wrap.append(table);
  if (opts.detail) {
    const tray = element('div','narrow-values text-small tabular-nums');
    [0,4].forEach(offset => {
      const line = element('div','value-line');
      line.append(element('span','key',offset ? '鱼 · 5–8 维' : '鱼 · 1–4 维'));
      for (const v of values[3].slice(offset,offset+4)) line.append(element('span','',decimal(v)));
      tray.append(line);
    });
    wrap.append(tray);
  }
  return wrap;
}
const hueByHead = (_r: number, c: number) => c < 4 ? 'one' : 'two';
const key8 = (c: number) => c;
const originFeature = (r: number, c: number) => r !== 3 ? '' : c === 0 ? '①' : c === 4 ? '⑤' : '';
const id = (e: HTMLElement, name: string) => { e.dataset.stage = name; return e; };
function twoViews(a: HTMLElement, b: HTMLElement) {
  return group('flow2',id(a,'before'),arrow(),id(b,'after'));
}
function boardsForHeads(label: string, tensor: Matrix[], showOrigin=false) {
  return group('pair',...tensor.map((mat,h) => {
    const hue = h ? 'two' : 'one';
    const board = matrix(label+'，头 '+(h+1),mat,{
      hue, active:rowOfFish, point:firstFishFeature,
      track:c=>4*h+c, stamp:(r,c)=>showOrigin ? originFeature(r,c+4*h) : ''
    });
    const body = showOrigin ? board : group('',board,
      element('div','sample text-small','鱼 · 第 1 维 ≈ '+decimal(mat[3][0])));
    return mini('头 '+(h+1),body,hue);
  }));
}
function grouped(label: string, values: Matrix, showOrigin=false) {
  return matrix(label,values,{bands:true,cols:['1','2','3','4','1','2','3','4'],hue:hueByHead,
    active:rowOfFish,point:(r,c)=>Boolean(originFeature(r,c)),track:key8,stamp:showOrigin ? originFeature : undefined});
}
function contraction(a: HTMLElement, b: HTMLElement, equals: string, result: HTMLElement) {
  return group('product',a,element('div','op','×'),b,element('div','op result-sign',equals),result);
}

function buildFrame(phase: AttentionPhase, data: AttentionTensors) {
  function setup() {
    const strip = element('div','strip text-small');
    features(8).forEach((n,c) => strip.append(element('div','sq line '+hueByHead(0,c),n)));
    const under = group('under',element('div','','头 1 · 4 维'),element('div','','头 2 · 4 维'));
    return group('setup',plate('d_model = 8','num_heads = 2　·　d_k = 8 ÷ 2 = 4',group('',strip,under)));
  }
  function projections() {
    const input = plate('x · 猫爱吃鱼','[1, 4, 8] · 样本 × 位置 × 特征',
      group('',matrix('x，四个位置各有八维',data.x,{active:rowOfFish,point:firstFishFeature}),
        element('div','sample text-small','x[0, 3, 0] ≈ '+decimal(data.x[3][0]))));
    const names = ['Q','K','V'] as const, roles = ['查询','键','值'];
    const branches = diagramSVG('branches',600,27);
    branches.setAttribute('preserveAspectRatio','none');
    drawPath(branches,'M300 0V10 M100 22V10H500V22 M300 10V22');
    [100,300,500].forEach(x=>drawPath(branches,'M'+(x-4)+' 18L'+x+' 23L'+(x+4)+' 18'));
    const projected = names.map((name,i) => {
      const t = matrix(name+'，每个字仍有八维',fromHeads(data[name]),{symbolic:true,active:rowOfFish,point:firstFishFeature});
      return mini(name+' · '+roles[i],group('',t,
        element('div','sample text-small','≈ '+decimal(data[name][0][3][0]))));
    });
    return group('fan-scene',input,branches,group('fan',...projected));
  }
  function splitView() {
    const q = fromHeads(data.Q);
    return twoViews(
      plate('Q','[1, 4, 8] · 每个字一行',matrix('Q 分头前',q,{active:rowOfFish,track:key8,stamp:originFeature})),
      plate('view 之后','[1, 4, 2, 4] · 位置 → 头 → 维',grouped('Q 分头后，仍按字排',q,true))
    );
  }
  function splitTranspose() {
    return twoViews(
      plate('按字排','[1, 4, 2, 4] · 位置在头之前',grouped('按位置组织的 Q',fromHeads(data.Q),true)),
      plate('按头排','[1, 2, 4, 4] · 头在位置之前',boardsForHeads('按头组织的 Q',data.Q,true))
    );
  }
  function score() {
    return contraction(
      plate('Q[0, 0]','字 × 特征',matrix('头 1 的 Q',data.Q[0],{
        hue:'one',active:rowOfFish,show:rowOfFish})),
      plate('K[0, 0] 的转置','特征 × 字',matrix('头 1 的 K 转置',transpose(data.K[0]),{
        rows:features(4),cols:words,corner:'维',hotCol:0,hotRow:-1,
        hue:'one',active:firstFeature,show:firstFeature})),
      '÷ 2 =',
      plate('scores[0, 0]','字 × 字',matrix('头 1 的分数',data.scores[0],{
        cols:words,corner:'字',hotCol:0,hue:'one',active:rowOfFish,point:firstFishFeature,show:firstFishFeature}))
    );
  }
  function normalize() {
    const options = {cols:words,corner:'字',hue:'one',active:rowOfFish,show:rowOfFish};
    return twoViews(
      plate('scores[0, 0]','头 1 · 每行有四个分数',matrix('softmax 之前的分数',data.scores[0],options)),
      plate('attn_weights[0, 0]','头 1 · 每行权重之和为 1',matrix('softmax 之后的权重',data.attn_weights[0],options))
    );
  }
  function aggregate() {
    return contraction(
      plate('attn_weights[0, 0]','列是四个字',matrix('鱼给四个字的权重',data.attn_weights[0],{
        cols:words,corner:'字',hue:'one',active:rowOfFish,show:rowOfFish})),
      plate('V[0, 0]','每行是一个字的 4 维 V',matrix('四个值向量，第一列是每个字的第一个数',data.V[0],{
        hue:'one',hotCol:0,hotRow:-1,active:firstFeature,show:firstFeature})),
      '=',
      plate('attn_output[0, 0]','头 1 · 每个字得到 4 维',matrix('头 1 的输出，鱼行第一列约为负零点零五一',data.attn_output[0],{
        hue:'one',hotCol:0,active:rowOfFish,point:firstFishFeature,show:rowOfFish}))
    );
  }
  function alignHeads() {
    return twoViews(
      plate('按头存放的 attn_output','[1, 2, 4, 4] · 头 × 位置 × 维',boardsForHeads('按头存放的注意力结果',data.attn_output)),
      plate('回到每个字','[1, 4, 2, 4] · 位置 × 头 × 维',grouped('把同一个字在两头的结果放到一起',data.merged))
    );
  }
  function joinHeads() {
    return twoViews(
      plate('每个字有两组 4 维','[1, 4, 2, 4]',grouped('同一个字的两个头',data.merged)),
      plate('attn_output · 拼接后','[1, 4, 8] · 每个字一行',matrix('合并后的每个字的八个特征',data.merged,{
        hue:hueByHead,active:rowOfFish,show:rowOfFish,detail:true,track:key8}))
    );
  }
  function projectOutput() {
    return twoViews(
      plate('attn_output','[1, 4, 8] · 拼好的两头',matrix('输出投影之前',data.merged,{
        hue:hueByHead,active:rowOfFish,show:rowOfFish,detail:true})),
      plate('output','[1, 4, 8] · 每个字的注意力输出',matrix('输出投影之后',data.output,{
        active:rowOfFish,point:firstFishFeature,show:rowOfFish,detail:true}))
    );
  }
  function returned() {
    const options = {active:rowOfFish,point:firstFishFeature,show:()=>true};
    const slices = [0,4].map(first => matrix('output 第 '+(first+1)+' 至 '+(first+4)+' 维',
      data.output.map(row=>row.slice(first,first+4)),{...options,
        cols:features(8).slice(first,first+4),point:(r,c)=>firstFishFeature(r,first+c)}));
    const out = plate('output','[1, 4, 8] · 样本 × 位置 × 特征',
      group('returned-output',group('return-wide',matrix('返回值 output',data.output,options)),group('return-slices',...slices)));
    const h = data.attn_weights.map((mat,i) => {
      const hue = i ? 'two' : 'one';
      return mini('头 '+(i+1),matrix('返回的注意力权重，头 '+(i+1),mat,{
        cols:words,corner:'字',hue,active:rowOfFish,show:()=>true}),hue);
    });
    const weights = plate('attn_weights','[1, 2, 4, 4] · 每头一张字与字的权重表',group('pair return-heads',...h));
    return group('result-pair',out,weights);
  }

  const draw = {
    setup, project: projections, "split-view": splitView, "split-transpose": splitTranspose,
    scores: score, weights: normalize, values: aggregate, align: alignHeads, merge: joinHeads,
    output: projectOutput, return: returned,
  };
  return draw[phase]();
}

function traceFish(stage: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const origins = new Map([...stage.querySelectorAll<HTMLElement>('[data-stage="before"] [data-track]')].map(mark=>
    [mark.dataset.track,mark.getBoundingClientRect()]));
  stage.querySelectorAll<HTMLElement>('[data-stage="after"] [data-track]').forEach(mark=>{
    const origin = origins.get(mark.dataset.track);
    if (!origin) return;
    const target = mark.getBoundingClientRect();
    const x = origin.x + origin.width/2 - target.x - target.width/2;
    const y = origin.y + origin.height/2 - target.y - target.height/2;
    mark.animate([{transform:'translate('+x+'px,'+y+'px)'}, {transform:'translate(0,0)'}],
      {duration:460,easing:'cubic-bezier(.2,.7,.3,1)'});
  });
}

export function AttentionDiagram({ phase, tensors }: { phase: AttentionPhase; tensors: AttentionTensors }) {
  const drawing = useRef<HTMLDivElement>(null);
  const previous = useRef<AttentionPhase | null>(null);
  useLayoutEffect(() => {
    const stage = drawing.current;
    if (!stage) return;
    stage.replaceChildren(buildFrame(phase, tensors));
    if (previous.current !== null && previous.current !== phase) traceFish(stage);
    previous.current = phase;
  }, [phase, tensors]);
  return <div className="attention-walk" data-phase={phase} ref={drawing} />;
}
