import { roadmapStages } from "../data/roadmapSkeleton";
import type { StageId } from "../types/schema";
import "./LearningRoute.css";

interface RouteProps {
  selected: StageId;
  onSelect: (stage: StageId) => void;
}

function StationDrawing({ stage }: { stage: StageId }) {
  const face = `url(#${stage}-face)`;
  const edge = `url(#${stage}-edge)`;
  const glass = `url(#${stage}-glass)`;
  return (
    <svg className="learning-route__drawing" viewBox="0 0 160 112" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={stage + "-face"} x2=".75" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".55" stopColor="var(--pale)" />
          <stop offset="1" stopColor="var(--tone)" />
        </linearGradient>
        <linearGradient id={stage + "-edge"} x2="1" y2=".2">
          <stop stopColor="var(--tone)" />
          <stop offset=".48" stopColor="var(--bright)" />
          <stop offset=".54" stopColor="var(--tone)" />
          <stop offset="1" stopColor="var(--pale)" />
        </linearGradient>
        <linearGradient id={stage + "-glass"} x2=".75" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="var(--pale)" stopOpacity=".9" />
        </linearGradient>
      </defs>
      {stage === "transformer" && (
        <>
          {[34, 17, 0].map(offset => (
            <g key={offset} transform={`translate(0 ${offset})`}>
              <path d="M28 33v5q0 2 4 4l42 19q6 3 12 0l42-19q4-2 4-4v-5" fill={edge} />
              <path d="M32 29 74 10q6-3 12 0l42 19q8 4 0 8L86 56q-6 3-12 0L32 37q-8-4 0-8Z" fill={offset ? face : glass} />
              <path d="M34 35 76 54q4 2 8 0l42-19" stroke="white" strokeOpacity=".9"/>
            </g>
          ))}
          <path d="m80 10 24 11-24 11-24-11Zm0 22 24 11-24 11-24-11Z" fill={face} stroke="none" />
          <path d="m44 23 48 22M56 17l48 22M68 12l48 22m0-11L68 45M104 17 56 39M92 12 44 34"
            transform="translate(0 4)" strokeOpacity=".66" strokeWidth="1.15" />
        </>
      )}
      {stage === "pretrain" && (
        <>
          <rect x="39" y="14" width="96" height="72" rx="12" fill={face} />
          <rect x="26" y="25" width="100" height="72" rx="12" fill={edge}/>
          <rect x="26" y="22" width="100" height="71" rx="12" fill={glass} />
          <path d="M30 48V34q0-8 9-8h67" stroke="#fff" strokeWidth="2" />
          <path d="M42 37v42h69"/>
          <path d="M43 49h69M43 63h69M60 38v39M79 38v39M98 38v39" strokeDasharray="2 4" strokeOpacity=".34"/>
          <path d="M47 40c9 0 7 15 17 13s7-6 14 4 11 4 16 8 9 5 16 5v8H47Z" stroke="none" fill={face} opacity=".75" />
          <path d="M47 40c9 0 7 15 17 13s7-6 14 4 11 4 16 8 9 5 16 5" strokeWidth="2.8" />
          <circle cx="110" cy="70" r="4.3" fill="var(--bright)" stroke="#fff" />
        </>
      )}
      {stage === "rl" && (
        <>
          <path d="M42 56h15c21 0 10-33 32-33h22M42 56h69M57 56c20 0 10 33 32 33h22" strokeWidth="2.4" />
          <circle cx="40" cy="59" r="15" fill={edge} />
          <circle cx="40" cy="55" r="15" fill={glass} />
          <circle cx="40" cy="55" r="6" fill={face} />
          {[23, 89].map(y => <g key={y}>
            <circle cx="114" cy={y+2} r="10" fill={edge} />
            <circle cx="114" cy={y} r="10" fill={glass} />
          </g>)}
          <circle cx="114" cy="59" r="17" fill={edge} />
          <circle cx="114" cy="55" r="17" fill={face} />
          <circle cx="114" cy="55" r="14" stroke="#fff" strokeOpacity=".8" />
          <path d="m107 55 5 5 9-10" strokeWidth="3" />
        </>
      )}
      {stage === "agent" && (
        <>
          <path d="M73 22h47q13 0 13 13v23q0 12-13 12h-1v12l-16-12H73q-12 0-12-12V34q0-12 12-12Z" fill={edge} />
          <path d="M73 18h47q13 0 13 13v23q0 12-13 12h-1v12l-16-12H73q-12 0-12-12V30q0-12 12-12Z" fill={face} />
          <path d="M79 34h35M97 44h17" strokeWidth="2.7" />
          <path d="M40 43h42q13 0 13 13v21q0 11-13 11H56L40 99V88q-13 0-13-12V55q0-12 13-12Z" fill={edge} />
          <path d="M40 39h42q13 0 13 13v21q0 11-13 11H56L40 95V84q-13 0-13-12V51q0-12 13-12Z" fill={glass} />
          <path d="M31 62V51q0-8 9-8h39" stroke="white" strokeWidth="2" />
          {[47, 61, 75].map(x => <circle key={x} cx={x} cy="62" r="3.6" stroke="none" fill="currentColor" />)}
        </>
      )}
      {stage === "harness" && (
        <>
          <rect x="27" y="19" width="99" height="76" rx="11" fill={edge} />
          <rect x="27" y="15" width="99" height="76" rx="11" fill={glass} />
          <path d="M28 33h97" />
          {[38, 45, 52].map(x => <circle key={x} cx={x} cy="24" r="1.7" stroke="none" fill="currentColor" />)}
          <path d="M41 48h12m-6 10h17M47 68h11m-17 10h12" strokeWidth="3" strokeOpacity=".6" />
          <rect x="73" y="48" width="65" height="49" rx="10" fill={edge} />
          <rect x="73" y="44" width="65" height="49" rx="10" fill={face} />
          <path d="M77 63v-9q0-6 6-6h43" stroke="white" strokeWidth="2" />
          <path d="m95 61-8 7 8 7m21-14 8 7-8 7m-7-18-7 22" strokeWidth="2.6" />
        </>
      )}
    </svg>
  );
}

export function LearningRoute({ selected, onSelect }: RouteProps) {
  return (
    <nav className="learning-route" aria-label="五阶段学习路线图">
      <ol className="learning-route__line">
        {roadmapStages.map((station, index) => (
          <li key={station.id} data-station={station.id}>
            <button
              type="button"
              className="learning-route__station"
              aria-pressed={selected === station.id}
              aria-controls="catalog"
              onClick={() => onSelect(station.id)}
            >
              <StationDrawing stage={station.id} />
              <span className="learning-route__stop" aria-hidden="true">{index + 1}</span>
              <strong>{station.title}</strong>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
