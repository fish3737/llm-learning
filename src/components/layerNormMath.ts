import type { Matrix } from "./CausalMatrix";

export type NormParameters = { gamma: number[]; beta: number[]; eps: number };
export type NormInputs = NormParameters & { residual: Matrix };

const average = (values: number[]) => values.reduce((sum, x) => sum + x, 0) / values.length;

export function rowMoments(values: number[]) {
  const mean = average(values);
  const centered = values.map(x => x - mean);
  const squares = centered.map(x => x * x);
  return { mean, centered, squares, variance: average(squares) };
}

export function layerNorm(input: NormInputs) {
  return input.residual.map(row => {
    const moments = rowMoments(row);
    const divisor = Math.sqrt(moments.variance + input.eps);
    const standardized = moments.centered.map(x => x / divisor);
    const output = standardized.map((x, i) => x * input.gamma[i] + input.beta[i]);
    return { ...moments, divisor, standardized, output };
  });
}
