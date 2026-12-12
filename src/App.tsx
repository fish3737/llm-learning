import { lazy, Suspense, useEffect, useState } from "react";
import { ArrowUpRight, Github, Layers3 } from "lucide-react";
import { roadmapNodes } from "./data/roadmapSkeleton";
import { LearningHome } from "./components/LearningHome";
import type { Course } from "./components/TeachingCourse";
import { api, pageRoute, sitePath } from "./paths";

// Old example links now lead to the corresponding roadmap section.
const legacy = location.hash.match(/^#\/map\/?([\w-]+)?$/)
  ?? pageRoute(location.pathname)?.match(/^\/examples\/([\w-]+)$/);
if (legacy) {
  const node = roadmapNodes.find(n => n.id === legacy[1]);
  history.replaceState(null, "", sitePath(node ? "/?stage=" + node.stageId + "#catalog" : "/"));
}

const route = pageRoute(location.pathname);
const isCourse = route === "/courses/transformer";

function LoadError() {
  return (
    <div className="notice" role="alert">
      课程加载失败，请检查网络连接。
      <button onClick={() => location.reload()}>重新加载</button>
    </div>
  );
}

// Only the course route needs these resources. Fetch the lesson and its renderer together.
const CourseReader = lazy(() =>
  Promise.all([
    import("./components/TeachingCourse"),
    api<Course>("/api/courses/transformer"),
  ]).then(([{ TeachingCourse }, course]) => ({
    default: ({ editable }: { editable: boolean }) => <TeachingCourse course={course} editable={editable} />,
  })).catch(() => ({ default: LoadError })),
);

function StudyPage() {
  const [editable, setEditable] = useState(false);
  useEffect(() => {
    if (import.meta.env.DEV) {
      api<{ editable: boolean }>("/api/author")
        .then(data => setEditable(data.editable))
        .catch(() => {});
    }
  }, []);

  return (
    <Suspense fallback={<p className="loading-course" role="status">正在加载课程…</p>}>
      <CourseReader editable={editable} />
    </Suspense>
  );
}

export default function App() {
  return (
    <>
      <header className="topbar">
        <a className="brand" href={sitePath("/")} aria-label="llm-learning 首页">
          <span className="brand-icon"><Layers3 size={23} /></span>
          <strong>llm-learning</strong>
        </a>
        <nav aria-label="相关项目" className="project-links">
          <a href="https://github.com/fish3737/llm-learning" target="_blank" rel="noreferrer"
            aria-label="llm-learning 的 GitHub 仓库" title="GitHub">
            <Github size={20} />
          </a>
          <a className="lab-link" href="https://github.com/fish3737/llm-lab" target="_blank" rel="noreferrer">
            LLM Lab <ArrowUpRight size={15} />
          </a>
        </nav>
      </header>
      <main className="page">
        {route === "/" ? <LearningHome /> : isCourse ? <StudyPage /> : (
          <div className="page-heading">
            <h1>课程不存在</h1>
            <a className="button secondary" href={sitePath("/")}>返回学习路线</a>
          </div>
        )}
      </main>
    </>
  );
}
