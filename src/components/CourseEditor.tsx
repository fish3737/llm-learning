import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { sitePath } from "../paths";

export type Field = [key: string, label: string, value: string];
export function CourseEditor({ target, title, fields, hint }: {
  target: string; title: string; fields: Field[]; hint?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Field[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const changes = draft.filter(([key,,original]) => values[key] !== original);
  useEffect(() => {
    if (!changes.length) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changes.length]);
  function open() {
    setDraft(fields);
    setValues(Object.fromEntries(fields.map(([key,,value]) => [key, value])));
    setError("");
    dialog.current?.showModal();
  }
  function close() {
    if (busy || (changes.length && !window.confirm("放弃这次未保存的修改？"))) return;
    setDraft([]);
    dialog.current?.close();
  }
  async function save() {
    setBusy(true);
    try {
      const response = await fetch(sitePath("/api/author/" + target), {
        method: "PATCH", headers: {"Content-Type":"application/json"},
        body: JSON.stringify(changes.map(([key,,before]) => ({key, before, value:values[key]}))),
      });
      if (!response.ok) throw Error(await response.text() || "保存失败，请重试。");
      setDraft([]);
      dialog.current?.close();
      // Reload the source so the code viewer, downloads and lesson navigation agree.
      window.setTimeout(() => location.reload(), 80);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败，请重试。");
    } finally { setBusy(false); }
  }
  return <>
    <button className="author-trigger" onClick={open}><Pencil size={14}/>{title}</button>
    <dialog ref={dialog} aria-label={title} className="author-dialog" onCancel={e => { e.preventDefault(); close(); }}>
      <form onSubmit={e => { e.preventDefault(); void save(); }}>
        <header><h2>{title}</h2></header>
        <div className="author-fields">
          {hint && <p>{hint}</p>}
          {draft.map(([key,label,original]) => (
            <label key={key}>{label}
              <textarea value={values[key]} spellCheck={false}
                className={target === "code" || target === "multi-head-code" || key === "fromScratchCode" ? "author-code" : ""}
                rows={target === "code" || target === "multi-head-code" || key === "fromScratchCode" ? 20 : Math.min(9, Math.max(2, Math.ceil(original.length / 42)))}
                onChange={e => setValues({...values, [key]: e.target.value})}/>
            </label>
          ))}
        </div>
        <footer>{error && <span role="alert">{error}</span>}
          <button type="button" className="button secondary" onClick={close} disabled={busy}>取消</button>
          <button className="button dark" disabled={busy || !changes.length}>{busy ? "正在保存…" : "保存修改"}</button>
        </footer>
      </form>
    </dialog>
  </>;
}
