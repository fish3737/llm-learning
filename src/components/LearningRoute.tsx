import type { StageId } from "../types/schema";
import "./LearningRoute.css";

interface RouteProps {
  selected: StageId | null;
  onSelect: (stage: StageId) => void;
}

const stations: { id: StageId; title: string }[] = [
  {
    id: "transformer",
    title: "Transformer 核心架构",
  },
  { id: "pretrain", title: "预训练与微调" },
  { id: "rl", title: "强化学习与后训练" },
  { id: "agent", title: "Agent 核心机制" },
  { id: "harness", title: "Agent 工程与评测" },
];

function StationDrawing({ stage }: { stage: StageId }) {
  const line = "var(--route-stroke)";
  const wash = "var(--route-wash)";
  const paper = "var(--route-paper)";
  const ink = "var(--route-ink)";
  return (
    <svg
      className="learning-route__drawing"
      viewBox="0 0 100 64"
      aria-hidden="true"
      fill="none"
      stroke={line}
      strokeWidth="1.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {stage === "transformer" && (
        <>
          {[16, 8, 0].map((offset) => (
            <g key={offset} transform={`translate(0,${offset})`}>
              <path d="M15 24 49 9 85 22 51 38Z" fill={offset ? wash : paper} />
              <path d="m15 24 36 14 34-16v3L51 41 15 27Z" fill={wash} />
            </g>
          ))}
          <g strokeWidth=".85">
            <path d="m27 19 36 14m-25-19 36 14M26 28l34-15m-22 20 35-16" />
          </g>
        </>
      )}
      {stage === "pretrain" && (
        <>
          <rect x="15" y="9" width="70" height="47" rx="6" fill={paper} />
          <path d="M24 17v30h53" />
          <path
            d="M26 26h49M26 36h49"
            strokeDasharray="2 4"
            strokeOpacity=".3"
          />
          <path
            d="m29 20 8 12 7-4 9 10 8-2 7 6h7"
            stroke={ink}
            strokeWidth="2"
          />
          <circle cx="75" cy="42" r="2.5" fill={ink} stroke="none" />
        </>
      )}
      {stage === "rl" && (
        <>
          <path d="M22 32h15c8 0 5-17 15-17h14M37 32h29M37 32c8 0 5 17 15 17h14" />
          <circle cx="21" cy="32" r="7" fill={paper} />
          <circle cx="72" cy="15" r="5" fill={wash} />
          <circle cx="72" cy="32" r="7" fill={paper} stroke={ink} />
          <path d="m68.5 32 2.5 2.5 4.5-5" stroke={ink} />
          <circle cx="72" cy="49" r="5" fill={wash} />
        </>
      )}
      {stage === "agent" && (
        <>
          <path d="M28 37C18 18 33 11 53 14l14 6m-8-1 8 1-3-7M72 27c10 19-5 26-25 23l-14-6m8 1-8-1 3 7" />
          <rect x="15" y="27" width="21" height="17" rx="5" fill={paper} />
          <path d="M21 33h9m-9 4h5" />
          <rect x="64" y="20" width="21" height="17" rx="5" fill={paper} />
          <path d="m71 25-3 3 3 3m7-6 3 3-3 3" />
          <circle cx="50" cy="32" r="4" fill={ink} stroke="none" />
        </>
      )}
      {stage === "harness" && (
        <>
          <rect x="14" y="9" width="72" height="47" rx="6" fill={paper} />
          <path d="M14 19h72" />
          <circle cx="21" cy="14" r="1.2" fill={line} stroke="none" />
          <circle cx="26" cy="14" r="1.2" fill={line} stroke="none" />
          <path d="M23 27h9m-9 9h9m-9 9h9" strokeOpacity=".65" />
          <rect x="37" y="25" width="30" height="4" rx="2" fill={wash} />
          <rect x="45" y="34" width="26" height="4" rx="2" fill={wash} />
          <rect
            x="56"
            y="43"
            width="20"
            height="4"
            rx="2"
            fill={ink}
            stroke="none"
          />
        </>
      )}
    </svg>
  );
}

export function LearningRoute({ selected, onSelect }: RouteProps) {
  return (
    <section className="learning-route" aria-label="五阶段学习路线图">
      <ol className="learning-route__line">
        {stations.map((station, index) => (
          <li key={station.id}>
            <button
              type="button"
              className="learning-route__station"
              aria-pressed={selected === station.id}
              aria-controls="catalog"
              onClick={() => onSelect(station.id)}
            >
              <StationDrawing stage={station.id} />
              <span className="learning-route__stop" aria-hidden="true">
                {index + 1}
              </span>
              <span className="learning-route__text">
                <strong>{station.title}</strong>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
