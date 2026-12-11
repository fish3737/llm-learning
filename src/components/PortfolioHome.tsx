import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { siteConfig } from '../data/siteConfig';
import { portfolioProjects } from '../data/portfolioProjects';
import { roadmapStages, roadmapNodes } from '../data/roadmapSkeleton';

interface PortfolioHomeProps {
  onEnterMap: () => void;
  onOpenLesson: (nodeId: string) => void;
}

export const PortfolioHome: React.FC<PortfolioHomeProps> = ({
  onEnterMap,
  onOpenLesson,
}) => {
  return (
    <div className="mx-auto max-w-3xl space-y-12 px-5 pt-12 pb-20 sm:pt-16">
      {/* 1. 纯净苹果风个人陈述区 */}
      <section className="space-y-4 px-1">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-[#6e6e73] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_0_0_1px_rgba(0,0,0,0.05)] backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#0071e3]" />
          LLM Post-Training · Agentic RL · Agent Harness
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
          {siteConfig.author.name}
        </h1>

        <p className="max-w-2xl text-[15px] leading-relaxed text-[#6e6e73]">
          {siteConfig.author.bio}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-medium">
          {[
            { label: 'GitHub', href: siteConfig.author.githubUrl },
            { label: 'Google Scholar', href: siteConfig.author.scholarUrl },
            { label: 'CV / 简历', href: siteConfig.author.resumeUrl },
            { label: 'Email', href: siteConfig.author.email },
          ].map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="apple-glass inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[#1d1d1f] transition hover:-translate-y-0.5"
            >
              {link.label}
              <ArrowUpRight className="h-3.5 w-3.5 text-[#86868b]" />
            </a>
          ))}
        </div>
      </section>

      {/* 2. 冲 Star 独立开源项目主卡片（Apple 磨砂毛玻璃焦点卡） */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#86868b]">
            Open-Source Atlas · 独立冲 Star 教学站
          </h2>
          <span className="font-mono text-xs text-[#86868b]">
            {roadmapStages.length} 阶 · {roadmapNodes.length} 讲
          </span>
        </div>

        <div
          onClick={onEnterMap}
          className="apple-glass group relative cursor-pointer overflow-hidden rounded-[24px] p-6 sm:p-8 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_44px_-12px_rgba(0,113,227,0.12)]"
        >
          {/* 玻璃底层柔和光晕 */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#0071e3]/10 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <div className="font-mono text-xs font-medium text-[#0071e3]">
                {siteConfig.starRepo.repoName}
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-[#1d1d1f]">
                {siteConfig.starRepo.chineseTitle}
              </h3>
              <p className="max-w-xl text-sm leading-relaxed text-[#6e6e73]">
                把架构演化图式与从 0 手撕的纯 PyTorch 代码放在同一张毛玻璃画布上联动。点击图式模块，右侧自动聚光灯高亮对应代码实现。
              </p>
            </div>

            <div className="shrink-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-xs font-medium text-white shadow-sm transition group-hover:bg-[#0077ed]">
                打开图谱 <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          <div className="relative mt-6 flex flex-wrap gap-2 border-t border-black/[0.06] pt-4">
            {roadmapStages.map((s, i) => (
              <span
                key={s.id}
                className="apple-inset rounded-full px-3 py-1 text-xs text-[#1d1d1f]/80"
              >
                <span className="mr-1 font-mono text-[11px] text-[#0071e3]">
                  0{i + 1}
                </span>
                {s.title}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3. 核心算法代表作（干净通透的毛玻璃面板列表） */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#86868b]">
            Selected Projects · 算法工程代表作
          </h2>
          <span className="font-mono text-xs text-[#86868b]">Metrics & Code</span>
        </div>

        <div className="apple-glass divide-y divide-black/[0.06] rounded-[24px] px-6 py-2">
          {portfolioProjects.map((proj, idx) => (
            <div key={proj.id} className="py-5">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-[#86868b]">
                    0{idx + 1}
                  </span>
                  <h3 className="text-[15px] font-semibold text-[#1d1d1f]">
                    {proj.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2.5 pl-7 sm:pl-0">
                  <span className="rounded-full bg-[#0071e3]/[0.08] px-2.5 py-0.5 font-mono text-xs font-medium text-[#0071e3]">
                    {proj.metrics[0]}
                  </span>
                  {proj.linkedMapNodeId && (
                    <button
                      onClick={() => onOpenLesson(proj.linkedMapNodeId!)}
                      className="rounded-full border border-black/[0.08] bg-white/80 px-2.5 py-0.5 text-xs font-medium text-[#1d1d1f] transition hover:border-[#0071e3] hover:text-[#0071e3]"
                    >
                      图式与代码
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-1.5 pl-7 text-xs leading-relaxed text-[#6e6e73]">
                {proj.tagline}
              </p>

              <div className="mt-2.5 flex flex-wrap gap-2 pl-7">
                {proj.techStack.map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-black/[0.035] px-2 py-0.5 font-mono text-[11px] text-[#6e6e73]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
