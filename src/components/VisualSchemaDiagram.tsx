import React from 'react';
import { DiagramStep } from '../types/schema';

interface VisualSchemaDiagramProps {
  kind: 'tensor-flow' | 'rl-group' | 'harness-loop';
  steps: DiagramStep[];
  activeIdx: number;
}

export const VisualSchemaDiagram: React.FC<VisualSchemaDiagramProps> = ({
  kind,
  steps,
  activeIdx,
}) => {
  if (kind === 'rl-group' && steps.length >= 4) {
    return (
      <svg viewBox="0 0 460 205" className="w-full h-auto select-none">
        <path
          d="M 102 102 L 144 46 M 102 102 L 144 102 M 102 102 L 144 158"
          stroke="rgba(15,23,42,0.15)"
          strokeWidth="1.4"
          fill="none"
        />
        <path
          d="M 238 46 L 270 102 M 238 102 L 270 102 M 238 158 L 270 102"
          stroke="rgba(15,23,42,0.15)"
          strokeWidth="1.4"
          fill="none"
        />
        <path d="M 352 102 L 374 102" stroke="#68686a" strokeWidth="1.6" fill="none" />

        <g>
          <rect
            x="12"
            y="68"
            width="90"
            height="68"
            rx="12"
            fill={activeIdx === 0 ? 'rgba(92,94,99,0.09)' : '#ffffff'}
            stroke={activeIdx === 0 ? '#68686a' : 'rgba(15,23,42,0.12)'}
            strokeWidth={activeIdx === 0 ? 2 : 1.2}
          />
          <text x="57" y="96" textAnchor="middle" fill="#1d1d1f" fontSize="11" fontWeight="600">
            Prompt q
          </text>
          <text x="57" y="114" textAnchor="middle" fill="#6e6e70" fontSize="10" fontFamily="monospace">
            G Rollouts
          </text>
        </g>

        <g>
          {[
            { y: 26, txt: 'o₁ → r = +1.0' },
            { y: 84, txt: 'o₂ → r =  0.0' },
            { y: 140, txt: 'o_G → r = +1.0' },
          ].map((b, i) => (
            <g key={i}>
              <rect
                x="144"
                y={b.y}
                width="94"
                height="38"
                rx="10"
                fill={activeIdx === 1 ? 'rgba(92,94,99,0.09)' : '#ffffff'}
                stroke={activeIdx === 1 ? '#68686a' : 'rgba(15,23,42,0.12)'}
                strokeWidth={activeIdx === 1 ? 2 : 1.2}
              />
              <text x="191" y={b.y + 23} textAnchor="middle" fill="#1d1d1f" fontSize="10" fontFamily="monospace">
                {b.txt}
              </text>
            </g>
          ))}
          <text x="191" y="195" textAnchor="middle" fill="#68686a" fontSize="10" fontFamily="monospace">
            Group Z-Score A_i (No Critic)
          </text>
        </g>

        <g>
          <rect
            x="270"
            y="68"
            width="82"
            height="68"
            rx="12"
            fill={activeIdx === 2 ? 'rgba(92,94,99,0.09)' : '#ffffff'}
            stroke={activeIdx === 2 ? '#68686a' : 'rgba(15,23,42,0.12)'}
            strokeWidth={activeIdx === 2 ? 2 : 1.2}
          />
          <text x="311" y="96" textAnchor="middle" fill="#1d1d1f" fontSize="11" fontWeight="600">
            PPO Clip
          </text>
          <text x="311" y="114" textAnchor="middle" fill="#6e6e70" fontSize="10" fontFamily="monospace">
            π_θ / π_old
          </text>
        </g>

        <g>
          <rect
            x="374"
            y="68"
            width="76"
            height="68"
            rx="12"
            fill={activeIdx === 3 ? 'rgba(92,94,99,0.09)' : '#ffffff'}
            stroke={activeIdx === 3 ? '#68686a' : 'rgba(15,23,42,0.12)'}
            strokeWidth={activeIdx === 3 ? 2 : 1.2}
          />
          <text x="412" y="96" textAnchor="middle" fill="#1d1d1f" fontSize="11" fontWeight="600">
            KL & Mask
          </text>
          <text x="412" y="114" textAnchor="middle" fill="#6e6e70" fontSize="10" fontFamily="monospace">
            mask = 1
          </text>
        </g>
      </svg>
    );
  }

  if (kind === 'harness-loop' && steps.length >= 4) {
    return (
      <svg viewBox="0 0 460 200" className="w-full h-auto select-none">
        <path d="M 205 50 L 255 50" stroke="#68686a" strokeWidth="1.5" fill="none" />
        <path d="M 345 78 L 345 122" stroke="#68686a" strokeWidth="1.5" fill="none" />
        <path d="M 255 150 L 205 150" stroke="#68686a" strokeWidth="1.5" fill="none" />
        <path d="M 115 122 L 115 78" stroke="rgba(15,23,42,0.25)" strokeWidth="1.4" strokeDasharray="4 3" fill="none" />

        {[
          { idx: 0, x: 25, y: 22, title: '① Context Compaction', sub: 'token budget fold' },
          { idx: 1, x: 255, y: 22, title: '② Policy Step', sub: 'tool_calls or stop' },
          { idx: 2, x: 255, y: 122, title: '③ Loop Guard', sub: 'hash repeat check' },
          { idx: 3, x: 25, y: 122, title: '④ Isolated Sandbox', sub: 'exec & head/tail clip' },
        ].map((b) => {
          const active = activeIdx === b.idx;
          return (
            <g key={b.idx}>
              <rect
                x={b.x}
                y={b.y}
                width="180"
                height="56"
                rx="12"
                fill={active ? 'rgba(92,94,99,0.09)' : '#ffffff'}
                stroke={active ? '#68686a' : 'rgba(15,23,42,0.12)'}
                strokeWidth={active ? 2 : 1.2}
              />
              <text x={b.x + 90} y={b.y + 24} textAnchor="middle" fill="#1d1d1f" fontSize="11" fontWeight="600">
                {b.title}
              </text>
              <text x={b.x + 90} y={b.y + 42} textAnchor="middle" fill="#6e6e70" fontSize="10" fontFamily="monospace">
                {b.sub}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  const boxW = Math.floor(420 / steps.length) - 10;
  return (
    <svg viewBox="0 0 460 135" className="w-full h-auto select-none">
      {steps.map((s, idx) => {
        const x = 16 + idx * (boxW + 12);
        const active = idx === activeIdx;
        return (
          <g key={s.id}>
            {idx > 0 && (
              <line
                x1={x - 12}
                y1="68"
                x2={x}
                y2="68"
                stroke={idx <= activeIdx ? '#68686a' : 'rgba(15,23,42,0.15)'}
                strokeWidth="1.6"
              />
            )}
            <rect
              x={x}
              y="26"
              width={boxW}
              height="82"
              rx="12"
              fill={active ? 'rgba(92,94,99,0.09)' : '#ffffff'}
              stroke={active ? '#68686a' : 'rgba(15,23,42,0.12)'}
              strokeWidth={active ? 2 : 1.2}
            />
            <text
              x={x + boxW / 2}
              y="50"
              textAnchor="middle"
              fill={active ? '#68686a' : '#868688'}
              fontSize="10"
              fontFamily="monospace"
              fontWeight="600"
            >
              0{idx + 1}
            </text>
            <text
              x={x + boxW / 2}
              y="71"
              textAnchor="middle"
              fill="#1d1d1f"
              fontSize="11"
              fontWeight="600"
            >
              {s.label.slice(0, 8)}
            </text>
            <text
              x={x + boxW / 2}
              y="91"
              textAnchor="middle"
              fill="#868688"
              fontSize="10"
              fontFamily="monospace"
            >
              L{s.codeRange[0]}–{s.codeRange[1]}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
