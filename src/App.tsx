import { useCallback, useEffect, useState } from "react";
import {
  BookOpenCheck,
  Box,
  BrainCircuit,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Cpu,
  ExternalLink,
  Layers3,
  SquareCode,
  Workflow,
} from "lucide-react";
import { roadmapNodes, roadmapStages } from "./data/roadmapSkeleton";
import { LessonWorkbench } from "./components/LessonWorkbench";
import { LearningRoute } from "./components/LearningRoute";
import { TeachingCourse, type Course } from "./components/TeachingCourse";
import { pageRoute, sitePath } from "./paths";
import type { StageId } from "./types/schema";

const lab = "https://github.com/fish3737/llm-lab";
const stageIcons = {
  transformer: Layers3,
  pretrain: Cpu,
  rl: BrainCircuit,
  agent: Workflow,
  harness: Box,
};
const stageNames: Record<StageId, string> = {
  transformer: "Transformer 核心架构",
  pretrain: "预训练与微调",
  rl: "强化学习与后训练",
  agent: "Agent 核心机制",
  harness: "Agent 工程与评测",
};
async function api<T>(path: string): Promise<T> {
  const resource = import.meta.env.MODE === "pages" ? path + ".json" : path;
  const r = await fetch(sitePath(resource));
  if (!r.ok) throw Error("请求失败");
  return r.json();
}

const initialURL = new URL(window.location.href);
const legacy = initialURL.hash.match(/^#\/map\/?([\w-]+)?$/);
if (legacy) {
  const node = roadmapNodes.find((n) => n.id === legacy[1]);
  history.replaceState(
    null,
    "",
    sitePath(node?.status === "demo-ready"
      ? "/examples/" + node.id
      : node
        ? "/?stage=" + node.stageId + "#catalog"
        : "/"),
  );
}
const locationURL = new URL(window.location.href);
const route = pageRoute(locationURL.pathname);
const isHome = route === "/";
const isCourse = route === "/courses/transformer";
const example = roadmapNodes.find(
  (n) =>
    n.status === "demo-ready" && route === "/examples/" + n.id,
);
const requestedStage = roadmapStages.find(
  (s) => s.id === locationURL.searchParams.get("stage"),
)?.id;

function Home() {
  const [opened, setOpened] = useState<StageId | null>(
    requestedStage || "transformer",
  );
  useEffect(() => {
    if (location.hash === "#catalog")
      document.getElementById("catalog")?.scrollIntoView();
  }, []);
  return (
    <>
      <div className="page-heading">
        <h1>算法岗学习路线</h1>
      </div>
      <LearningRoute
        selected={opened}
        onSelect={(id) => {
          setOpened(id);
          requestAnimationFrame(() =>
            document
              .getElementById("stage-" + id)
              ?.scrollIntoView({
                block: "start",
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              }),
          );
        }}
      />
      <section id="catalog" className="catalog">
        <div className="section-title">
          <h2>路线目录</h2>
        </div>
        <div className="stage-list">
          {roadmapStages.map((stage) => {
            const Icon = stageIcons[stage.id],
              open = opened === stage.id;
            const lessons = roadmapNodes.filter((n) => n.stageId === stage.id);
            return (
              <article
                id={"stage-" + stage.id}
                className={"stage " + (open ? "open" : "")}
                key={stage.id}
              >
                <button
                  className="stage-head"
                  aria-expanded={open}
                  onClick={() => setOpened(open ? null : stage.id)}
                >
                  <span className={"icon-box " + stage.id}>
                    <Icon size={21} />
                  </span>
                  <span className="stage-info">
                    <strong>{stageNames[stage.id]}</strong>
                  </span>
                  <ChevronDown size={17} className="chev" />
                </button>
                {open && (
                  <div className="topic-list">
                    {stage.id === "transformer" && (
                      <a href={sitePath("/courses/transformer")} className="topic featured">
                        <BookOpenCheck size={16} />
                        <b>从零手写 Transformer</b>
                        <ChevronRight size={15} />
                      </a>
                    )}
                    {lessons.map((n) =>
                      n.status === "demo-ready" ? (
                        <a
                          className="topic"
                          href={sitePath("/examples/" + n.id)}
                          key={n.id}
                        >
                          <SquareCode size={16} />
                          <b>{n.title}</b>
                          <ChevronRight size={15} />
                        </a>
                      ) : (
                        <div className="topic planned" key={n.id} title="规划中">
                          <CircleDot size={15} />
                          <b>{n.title}</b>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}

function courseHash() {
  return location.hash === "#training" ? "logits" : location.hash.slice(1);
}

export default function App() {
  const [course, setCourse] = useState<Course | null>(null);
  const [editable, setEditable] = useState(false);
  useEffect(() => {
    if (isCourse || example) api<{editable:boolean}>("/api/author").then(v => setEditable(v.editable)).catch(() => {});
  }, []);
  const [error, setError] = useState("");
  const [active, setActive] = useState(courseHash);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    if (!isCourse) return;
    api<Course>("/api/courses/transformer")
      .then((lesson) => {
        if (alive) {
          setCourse(lesson);
          setError("");
        }
      })
      .catch(() => {
        if (alive) setError("课程服务连接失败，请重试。");
      });
    return () => {
      alive = false;
    };
  }, [attempt]);
  useEffect(() => {
    const update = () => setActive(courseHash());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    const pageTitle = isCourse ? "从零手写 Transformer" : example?.title;
    if (pageTitle) document.title = pageTitle + " · llm-learning";
  }, []);
  const onStep = useCallback((id: string) => {
    location.hash = id;
    setActive(id);
  }, []);
  return (
    <>
      <header className="topbar">
        <a className="brand" href={sitePath("/")} aria-label="llm-learning 首页">
          <span className="brand-icon"><Layers3 size={23}/></span>
          <strong>llm-learning</strong>
        </a>
        <a className="lab-link" href={lab} target="_blank" rel="noreferrer">
          LLM Lab <ExternalLink size={14}/>
        </a>
      </header>
      <main>
        <div className="page">
          {error && (
            <div className="notice" role="alert">
              {error}{" "}
              {!course && (
                <button onClick={() => setAttempt((n) => n + 1)}>
                  重新加载
                </button>
              )}
            </div>
          )}
          {isCourse && !course && !error && <p role="status">正在加载课程…</p>}
          {isHome && <Home />}
          {course && isCourse && (
            <TeachingCourse
              editable={editable}
              course={course}
              active={active || "embedding"}
              onStep={onStep}
            />
          )}
          {example && (
            <LessonWorkbench
              editable={editable}
              node={example}
              onBackToMap={() =>
                location.assign(sitePath("/?stage=" + example.stageId + "#catalog"))
              }
              onSelectNode={(id) => location.assign(sitePath("/examples/" + id))}
            />
          )}
          {!isHome && !isCourse && !example && (
            <div className="page-heading">
              <h1>课程不存在</h1>
              <a className="button secondary" href={sitePath("/")}>
                返回学习路线
              </a>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
