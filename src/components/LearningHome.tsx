import { useEffect, useLayoutEffect, useState } from "react";
import { ArrowRight, BookOpen, ChevronRight, Clock3 } from "lucide-react";
import { roadmapNodes, roadmapStages } from "../data/roadmapSkeleton";
import { api, sitePath } from "../paths";
import type { StageId } from "../types/schema";
import { LearningRoute } from "./LearningRoute";
import type { Step } from "./TeachingCourse";
import "./LearningHome.css";

interface Outline {
  title: string;
  steps: Pick<Step, "id" | "title">[];
}

function stageFromURL() {
  const stage = new URLSearchParams(location.search).get("stage");
  return roadmapStages.find(item => item.id === stage)?.id ?? "transformer";
}

function ChapterList({ outline }: { outline: Outline | null }) {
  const url = sitePath("/courses/transformer/");
  return (
    <article className="catalog-card course-outline">
      <a className="course-entry" href={url}>
        <span className="catalog-icon"><BookOpen size={21} /></span>
        <h3>{outline?.title ?? "从零手写 Transformer"}</h3>
        <span className="start-course">开始学习 <ArrowRight size={16} /></span>
      </a>
      {outline && (
        <ol className="chapter-list" style={{ gridTemplateRows: `repeat(${Math.ceil(outline.steps.length / 2)}, 1fr)` }}>
          {outline.steps.map((step, index) => (
            <li key={step.id}>
              <a href={url + "#" + step.id}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                {step.title}
                <ChevronRight size={15} />
              </a>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}

export function LearningHome() {
  const [selected, setSelected] = useState(stageFromURL);
  const [outline, setOutline] = useState<Outline | null>(null);
  const planned = roadmapNodes.filter(node => node.stageId === selected);
  const hasCourse = selected === "transformer";

  useEffect(() => {
    const restore = () => setSelected(stageFromURL());
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  useLayoutEffect(() => {
    // On narrow screens the chapter links change the height available for scrolling.
    if (location.hash === "#catalog") document.getElementById("catalog")?.scrollIntoView();
  }, [outline, selected]);

  useEffect(() => {
    if (!hasCourse || outline) return;
    // The main entry still opens the full course if the lightweight index is unavailable.
    api<Outline>("/api/courses/transformer/outline").then(setOutline).catch(() => {});
  }, [hasCourse, outline]);

  function selectStage(id: StageId) {
    if (id !== selected) {
      const url = new URL(location.href);
      url.searchParams.set("stage", id);
      url.hash = "";
      history.pushState(null, "", url);
      setSelected(id);
    }
    requestAnimationFrame(() => {
      const catalog = document.getElementById("catalog");
      if (catalog && catalog.getBoundingClientRect().top > window.innerHeight - 155) {
        catalog.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }
    });
  }

  return (
    <>
      <div className="page-heading">
        <h1>算法岗学习路线</h1>
      </div>
      <LearningRoute selected={selected} onSelect={selectStage} />
      <section id="catalog" className="catalog" aria-labelledby="catalog-title">
        <h2 id="catalog-title">路线目录</h2>
        <div className="catalog-grid" key={selected} aria-live="polite">
          {hasCourse && <ChapterList outline={outline} />}
          {planned.length > 0 && (
            <article className="catalog-card planned">
              <h3><Clock3 size={17} />规划中</h3>
              <ul>
                {planned.map(node => <li key={node.id}>{node.title}</li>)}
              </ul>
            </article>
          )}
        </div>
      </section>
    </>
  );
}
