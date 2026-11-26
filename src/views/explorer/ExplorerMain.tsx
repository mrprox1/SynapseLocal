import { lazy, Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { MarkdownEditor } from "@/components/MarkdownEditor";
import { MarkdownPreview } from "@/components/MarkdownPreview";
import { cn } from "@/lib/utils";
import { useUi } from "@/store/ui";
import { useWorkspace } from "@/store/workspace";
import { openLink } from "@/views/docs/DocsView";

const PdfViewer = lazy(() => import("@/components/PdfViewer").then((m) => ({ default: m.PdfViewer })));

export function ExplorerMain() {
  const current = useUi((s) => s.current);
  const isPdf = useWorkspace((s) => current != null && s.pdfs.includes(current));
  const exists = useWorkspace((s) => current != null && (s.files[current]?.category === "other" || s.pdfs.includes(current)));
  const [preview, setPreview] = useState(false);
  const focus = useUi((s) => s.focus);
  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && useUi.setState({ focus: false });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isPdf && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "e") {
        e.preventDefault();
        setPreview((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isPdf]);
  if (!current || !exists)
    return <div className="flex flex-1 items-center justify-center text-muted-foreground">Select a file</div>;
  return (
    <>
      <div className="flex justify-end gap-1 border-b px-2 py-1">
        <Button variant="ghost" size="sm" title="Esc to exit" onClick={() => useUi.setState({ focus: !focus })}>
          {focus ? "Exit focus" : "Focus"}
        </Button>
        {!isPdf && <Button variant="ghost" size="sm" title="Ctrl+E" onClick={() => setPreview((p) => !p)}>
          {preview ? "Edit" : "Preview"}
        </Button>}
      </div>
      <div className={cn("mx-auto min-h-0 w-full flex-1", focus && "max-w-[70ch]")}>
        {isPdf ? (
          <Suspense fallback={<div className="p-6">Loading PDF viewer…</div>}><PdfViewer key={current} path={current} /></Suspense>
        ) : preview ? (
          <MarkdownPreview path={current} onLink={(t) => openLink(t).catch(console.error)} />
        ) : (
          <MarkdownEditor path={current} />
        )}
      </div>
    </>
  );
}
