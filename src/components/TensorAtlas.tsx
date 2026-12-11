/** An exploded tensor stack. Each plane uses the same oblique projection. */
export function TensorAtlas() {
  const point = (u: number, v: number, y: number) => [
    185 + 112 * u - 88 * v,
    y + 39 * u + 47 * v,
  ];
  const poly = (pairs: number[][]) => pairs.map((p) => p.join(",")).join(" ");
  const line = (u: number, v: number, a: number, b: number, y: number) =>
    poly([point(u, v, y), point(a, b, y)]);
  return (
    <svg
      className="tensor-atlas"
      viewBox="0 0 440 282"
      role="img"
      aria-label="从下到上的三个张量平面，依次是嵌入、因果注意力和词表投影"
    >
      <defs>
        <linearGradient id="sheet" x2=".9" y2="1">
          <stop stopColor="#fefeff" />
          <stop offset="1" stopColor="#d5d5d7" />
        </linearGradient>
        <linearGradient id="edge">
          <stop stopColor="#cbcbcd" />
          <stop offset=".55" stopColor="#a3a3a5" />
          <stop offset="1" stopColor="#e1e1e3" />
        </linearGradient>
        <filter id="atlas-shadow" x="-45%" y="-65%" width="200%" height="250%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <ellipse
        cx="200"
        cy="235"
        rx="96"
        ry="20"
        fill="#828284"
        opacity=".19"
        filter="url(#atlas-shadow)"
      />
      {[
        { y: 142, name: "Token embedding" },
        { y: 88, name: "Causal attention" },
        { y: 32, name: "Output logits" },
      ].map(({ y, name }, layer) => {
        const corners = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ].map(([u, v]) => point(u, v, y));
        return (
          <g key={name}>
            <polygon
              points={poly([
                ...corners.slice(1),
                ...corners
                  .slice(1)
                  .reverse()
                  .map(([x, h]) => [x, h + 6]),
              ])}
              fill="url(#edge)"
              stroke="#a6a6a8"
              strokeWidth=".8"
            />
            <polygon
              points={poly(corners)}
              fill="url(#sheet)"
              stroke="#939395"
              strokeWidth="1.2"
            />
            {Array.from({ length: 7 }, (_, i) => (
              <g
                key={i}
                fill="none"
                stroke="#acacae"
                strokeWidth=".7"
                opacity=".72"
              >
                <polyline points={line((i + 1) / 8, 0, (i + 1) / 8, 1, y)} />
                <polyline points={line(0, (i + 1) / 8, 1, (i + 1) / 8, y)} />
              </g>
            ))}
            {Array.from({ length: 64 }, (_, i) => {
              const u = i % 8,
                v = Math.floor(i / 8);
              const level =
                layer === 1
                  ? u <= v
                    ? (((u * 3 + v) % 6) + 2) / 10
                    : 0
                  : layer === 2
                    ? ((u * 3 + v * 7 + u * v) % 13) / 16
                    : ((u + 2 * v) % 5) / 12;
              return (
                <polygon
                  key={i}
                  points={poly(
                    [
                      [u, v],
                      [u + 1, v],
                      [u + 1, v + 1],
                      [u, v + 1],
                    ].map(([a, b]) => point(a / 8, b / 8, y)),
                  )}
                  fill="#7a7a7c"
                  opacity={level}
                />
              );
            })}
            <path
              d={`M 297 ${y + 39} h 12 l 13 -9 h 8`}
              fill="none"
              stroke="#909092"
            />
            <text
              x="335"
              y={y + 33}
              fill="#5d5d5f"
              fontSize="10.5"
              fontFamily="monospace"
            >
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
