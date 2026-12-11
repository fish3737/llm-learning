import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { roadmapNodes, roadmapStages } from '../data/roadmapSkeleton';
import { RoadmapNode, StageId } from '../types/schema';

interface RoadmapCanvasProps {
  completedIds: string[];
  onToggleComplete: (id: string, e: React.MouseEvent) => void;
  onSelectNode: (nodeId: string) => void;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

export const RoadmapCanvas: React.FC<RoadmapCanvasProps> = ({
  completedIds,
  onToggleComplete,
  onSelectNode,
}) => {
  const [layoutMode, setLayoutMode] = useState<'syllabus' | 'graph'>('syllabus');
  const [stageFilter, setStageFilter] = useState<StageId | 'all'>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const filteredStages = useMemo(
    () =>
      stageFilter === 'all'
        ? roadmapStages
        : roadmapStages.filter((s) => s.id === stageFilter),
    [stageFilter]
  );

  const COL_W = 212;
  const COL_GAP = 40;
  const ROW_H = 92;
  const ROW_GAP = 16;
  const PAD_X = 24;
  const PAD_Y = 58;

  const graphPositions = useMemo(() => {
    const map = new Map<string, { x: number; y: number; node: RoadmapNode }>();
    roadmapStages.forEach((st, col) => {
      const nodes = roadmapNodes
        .filter((n) => n.stageId === st.id)
        .sort((a, b) => a.order - b.order);
      nodes.forEach((node, row) => {
        map.set(node.id, {
          x: PAD_X + col * (COL_W + COL_GAP),
          y: PAD_Y + row * (ROW_H + ROW_GAP),
          node,
        });
      });
    });
    return map;
  }, []);

  const totalW = PAD_X * 2 + 5 * COL_W + 4 * COL_GAP;
  const totalH = PAD_Y + 4 * (ROW_H + ROW_GAP) + 18;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-5 pt-10 pb-20 sm:pt-14">
      {/* 顶部标题与苹果分段胶囊切换 */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <div className="font-mono text-xs font-medium text-[#0071e3]">
            FROM-SCRATCH ATLAS · 已掌握 {completedIds.length}/{roadmapNodes.length}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-3xl">
            LLM & Agent 算法图式与手撕目录
          </h1>
          <p className="text-sm text-[#6e6e73]">
            每一节将架构图式与从 0 手写的纯 PyTorch 代码并排放在同一块磨砂玻璃画布上联动。
          </p>
        </div>

        <div className="apple-glass-pill flex items-center self-start rounded-full p-1 text-xs sm:self-auto">
          <button
            onClick={() => setLayoutMode('syllabus')}
            className={`rounded-full px-3.5 py-1 transition ${
              layoutMode === 'syllabus'
                ? 'bg-[#1d1d1f] font-medium text-white shadow-sm'
                : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            章节目录
          </button>
          <button
            onClick={() => setLayoutMode('graph')}
            className={`rounded-full px-3.5 py-1 transition ${
              layoutMode === 'graph'
                ? 'bg-[#1d1d1f] font-medium text-white shadow-sm'
                : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            依赖拓扑
          </button>
        </div>
      </div>

      {layoutMode === 'syllabus' ? (
        <div className="space-y-6">
          {/* 顶部章节过滤胶囊 */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setStageFilter('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                stageFilter === 'all'
                  ? 'bg-[#1d1d1f] text-white shadow-sm'
                  : 'apple-glass text-[#6e6e73] hover:text-[#1d1d1f]'
              }`}
            >
              全部章节 ({roadmapNodes.length})
            </button>
            {roadmapStages.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setStageFilter(s.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  stageFilter === s.id
                    ? 'bg-[#0071e3] text-white shadow-sm'
                    : 'apple-glass text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                0{idx + 1} {s.title}
              </button>
            ))}
          </div>

          {/* 磨砂玻璃分章卡片 */}
          <div className="space-y-6">
            {filteredStages.map((stage) => {
              const globalIdx = roadmapStages.findIndex((s) => s.id === stage.id);
              const nodes = roadmapNodes
                .filter((n) => n.stageId === stage.id)
                .sort((a, b) => a.order - b.order);

              return (
                <section
                  key={stage.id}
                  className="apple-glass grid grid-cols-1 gap-4 rounded-[24px] p-6 md:grid-cols-12 md:gap-8"
                >
                  <div className="md:col-span-4 space-y-1.5">
                    <span className="inline-block rounded-full bg-[#0071e3]/[0.08] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0071e3]">
                      Part {ROMAN[globalIdx]}
                    </span>
                    <h2 className="text-base font-semibold text-[#1d1d1f]">
                      {stage.title}
                    </h2>
                    <p className="text-xs leading-relaxed text-[#6e6e73]">
                      {stage.subtitle}
                    </p>
                  </div>

                  <div className="md:col-span-8 divide-y divide-black/[0.06]">
                    {nodes.map((node) => {
                      const done = completedIds.includes(node.id);
                      return (
                        <div
                          key={node.id}
                          onClick={() => onSelectNode(node.id)}
                          className="group flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-3.5 transition hover:bg-white/70"
                        >
                          <div className="flex items-baseline gap-3.5 min-w-0">
                            <span className="font-mono text-xs text-[#86868b]">
                              {globalIdx + 1}.{node.order}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-[#1d1d1f] group-hover:text-[#0071e3] transition">
                                  {node.title}
                                </span>
                                {node.status === 'demo-ready' && (
                                  <span className="rounded-full bg-[#0071e3]/[0.1] px-2 py-0.5 font-mono text-[10px] font-medium text-[#0071e3]">
                                    Interactive
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-xs text-[#6e6e73]">
                                {node.subtitle}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <span className="hidden text-xs font-medium text-[#86868b] group-hover:text-[#0071e3] sm:inline">
                              图式 + 代码 →
                            </span>
                            <button
                              onClick={(e) => onToggleComplete(node.id, e)}
                              title="标记已学完"
                              className={`flex h-4 w-4 items-center justify-center rounded-full border transition ${
                                done
                                  ? 'border-[#0071e3] bg-[#0071e3] text-white'
                                  : 'border-black/15 bg-white/80 hover:border-[#0071e3]'
                              }`}
                            >
                              {done && <Check className="h-2.5 w-2.5" />}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        /* 亮白磨砂拓扑脉络图 */
        <div className="apple-glass overflow-x-auto rounded-[24px] p-5">
          <div style={{ width: totalW, height: totalH }} className="relative">
            {roadmapStages.map((st, col) => (
              <div
                key={st.id}
                style={{ left: PAD_X + col * (COL_W + COL_GAP), top: 12, width: COL_W }}
                className="absolute border-b border-black/[0.08] pb-2"
              >
                <span className="font-mono text-xs font-semibold text-[#0071e3]">
                  0{col + 1}
                </span>
                <span className="ml-2 text-xs font-semibold text-[#1d1d1f]">
                  {st.title}
                </span>
              </div>
            ))}

            <svg
              width={totalW}
              height={totalH}
              className="pointer-events-none absolute inset-0"
            >
              {Array.from(graphPositions.values()).flatMap(({ x, y, node }) =>
                node.prerequisites.map((preId) => {
                  const src = graphPositions.get(preId);
                  if (!src) return null;
                  const sameCol = src.x === x;
                  const sx = sameCol ? src.x + COL_W / 2 : src.x + COL_W;
                  const sy = sameCol ? src.y + ROW_H : src.y + ROW_H / 2;
                  const ex = sameCol ? x + COL_W / 2 : x;
                  const ey = sameCol ? y : y + ROW_H / 2;
                  const d = sameCol
                    ? `M ${sx} ${sy} L ${ex} ${ey}`
                    : `M ${sx} ${sy} C ${sx + 20} ${sy}, ${ex - 20} ${ey}, ${ex} ${ey}`;
                  const active = hoveredId === node.id || hoveredId === preId;
                  return (
                    <path
                      key={`${preId}-${node.id}`}
                      d={d}
                      fill="none"
                      stroke={active ? '#0071e3' : 'rgba(15,23,42,0.12)'}
                      strokeWidth={active ? 2 : 1.2}
                    />
                  );
                })
              )}
            </svg>

            {Array.from(graphPositions.values()).map(({ x, y, node }) => {
              const active =
                hoveredId === node.id ||
                node.prerequisites.includes(hoveredId || '') ||
                roadmapNodes.some(
                  (n) => n.id === hoveredId && n.prerequisites.includes(node.id)
                );

              return (
                <div
                  key={node.id}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectNode(node.id)}
                  style={{ left: x, top: y, width: COL_W, height: ROW_H }}
                  className={`absolute cursor-pointer rounded-2xl border p-3.5 transition ${
                    active
                      ? 'border-[#0071e3] bg-[#0071e3]/[0.06] shadow-md'
                      : 'border-black/[0.07] bg-white/80 hover:border-[#0071e3]/50 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#86868b]">
                    <span>#{node.order}</span>
                    {node.status === 'demo-ready' && (
                      <span className="font-semibold text-[#0071e3]">● Live</span>
                    )}
                  </div>
                  <div className="mt-1 line-clamp-1 text-xs font-semibold text-[#1d1d1f]">
                    {node.title}
                  </div>
                  <div className="mt-0.5 line-clamp-1 text-[11px] text-[#6e6e73]">
                    {node.subtitle}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
