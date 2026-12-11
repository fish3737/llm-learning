import { affine, applyFFNInput, type FeedForwardData } from "./FeedForwardDiagram";
import { layerNorm, type NormParameters } from "./layerNormMath";
import type { Matrix } from "./CausalMatrix";

type Linear = { weight: Matrix; bias: number[] };
export type DecoderData = {
  vocab: string[]; ids: number[]; targets: number[];
  token: Matrix; position: Matrix; norm1: NormParameters; norm: NormParameters;
  qkv: Linear; heads: number; attnOut: Linear; readout: Linear;
};
const plus = (a: Matrix, b: Matrix) => a.map((row,r) => row.map((v,c) => v + b[r][c]));
const norm = (x: Matrix, params: NormParameters) => layerNorm({...params,residual:x}).map(row => row.output);

export function softmax(row: number[]) {
  const max = Math.max(...row);
  const exp = row.map(x => Math.exp(x-max));
  const total = exp.reduce((a,b) => a+b,0);
  return exp.map(x => x/total);
}
export function projectBlock(data: DecoderData, ffn: FeedForwardData) {
  const block = plus(ffn.residual, ffn.z2);
  const h = norm(block,data.norm);
  const logits = affine(h,data.readout.weight,data.readout.bias);
  return {block,h,logits,probs:logits.map(softmax)};
}

// Execute the same causal forward pass as TinyTransformer on the current context window.
export function decode(ids: number[], data: DecoderData, ffn: FeedForwardData) {
  const context = ids.slice(-data.position.length);
  const x = context.map((id,r) => data.token[id].map((v,c) => v + data.position[r][c]));
  const qkv = affine(norm(x,data.norm1),data.qkv.weight,data.qkv.bias);
  const width = x[0].length;
  const depth = width / data.heads;
  const joined = qkv.map((query,r) => {
    const visible = qkv.slice(0,r+1);
    const output: number[] = [];
    for (let offset=0;offset<width;offset+=depth) {
      const q = query.slice(offset,offset+depth);
      const scores = visible.map(key => q.reduce((sum,v,c) => sum+v*key[width+offset+c],0)/Math.sqrt(depth));
      const weights = softmax(scores);
      for (let c=0;c<depth;c++) {
        output.push(weights.reduce((sum,w,t) => sum+w*visible[t][2*width+offset+c],0));
      }
    }
    return output;
  });
  const residual = plus(x,affine(joined,data.attnOut.weight,data.attnOut.bias));
  return {context,...projectBlock(data,applyFFNInput(ffn,residual,norm(residual,ffn.norm2)))};
}
