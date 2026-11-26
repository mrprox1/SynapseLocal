import { useEffect, useRef, useState } from "react";
import { readFile } from "@tauri-apps/plugin-fs";
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type RenderTask } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { Button } from "@/components/ui/button";
import { PdfCMapReader, PdfStandardFontReader } from "@/lib/pdfResources";
import { useWorkspace } from "@/store/workspace";

GlobalWorkerOptions.workerSrc = workerUrl;

export function PdfViewer({ path }: { path: string }) {
  const root = useWorkspace((s) => s.root);
  const revision = useWorkspace((s) => s.pdfRevision);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let task: ReturnType<typeof getDocument> | undefined;
    setPdf(null);
    setPage(1);
    setError(null);
    const load = async () => {
      if (!root) throw new Error("No workspace is open");
      const data = await readFile(`${root}/${path}`);
      if (cancelled) return;
      task = getDocument({
        data,
        isEvalSupported: false,
        CMapReaderFactory: PdfCMapReader,
        StandardFontDataFactory: PdfStandardFontReader,
        useWorkerFetch: false,
      });
      const doc = await task.promise;
      if (!cancelled) setPdf(doc);
    };
    load().catch((e) => {
      if (!cancelled) setError(`Could not open PDF: ${String(e)}`);
    });
    return () => {
      cancelled = true;
      if (task) void task.destroy().catch(console.error);
    };
  }, [root, path, revision]);

  useEffect(() => {
    if (!pdf || !canvas.current) return;
    let cancelled = false;
    let render: RenderTask | undefined;
    const element = canvas.current;
    setError(null);
    const draw = async () => {
      const pdfPage = await pdf.getPage(page);
      if (cancelled) return;
      const viewport = pdfPage.getViewport({ scale: zoom * 96 / 72 });
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.ceil(viewport.width * ratio);
      element.height = Math.ceil(viewport.height * ratio);
      element.style.width = `${viewport.width}px`;
      element.style.height = `${viewport.height}px`;
      const context = element.getContext("2d");
      if (!context) throw new Error("Canvas is unavailable");
      render = pdfPage.render({ canvasContext: context, viewport, transform: [ratio, 0, 0, ratio, 0, 0] });
      await render.promise;
    };
    draw().catch((e) => {
      if (!cancelled) setError(`Could not render PDF page: ${String(e)}`);
    });
    return () => {
      cancelled = true;
      render?.cancel();
    };
  }, [pdf, page, zoom]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center justify-center gap-2 border-b p-2 text-sm">
        <Button variant="outline" size="sm" disabled={!pdf || page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
        <span aria-live="polite">Page {page} of {pdf?.numPages ?? "–"}</span>
        <Button variant="outline" size="sm" disabled={!pdf || page >= pdf.numPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        <Button variant="outline" size="sm" aria-label="Zoom out" disabled={!pdf || zoom <= 0.5} onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>−</Button>
        <span>{Math.round(zoom * 100)}%</span>
        <Button variant="outline" size="sm" aria-label="Zoom in" disabled={!pdf || zoom >= 2.5} onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}>+</Button>
      </div>
      {error && <p role="alert" className="p-6 text-destructive">{error}</p>}
      {!pdf && !error ? (
        <p className="p-6">Loading PDF…</p>
      ) : pdf ? (
        <div className="min-h-0 flex-1 overflow-auto p-4">
          <canvas key={`${page}-${zoom}`} ref={canvas} role="img" aria-label={`PDF page ${page} of ${pdf.numPages}`} className="mx-auto bg-white shadow" />
        </div>
      ) : null}
    </div>
  );
}
