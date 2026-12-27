import { useEffect, useRef, useState } from "react";
// The default build only runs in the newest browsers.
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerUrl;

/** Draws every page on a canvas. Built-in PDF viewers misbehave in iframes, above all on phones. */
export default function PdfPreview({ pdf }: { pdf: Blob }) {
  const pages = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const draw = async () => {
      const task = getDocument({ data: await pdf.arrayBuffer() });
      try {
        const document_ = await task.promise;
        const canvases: HTMLCanvasElement[] = [];
        for (let number = 1; number <= document_.numPages; number++) {
          const page = await document_.getPage(number);
          // Drawn at twice the size of an A4 page on screen, so it stays sharp when scaled to fit.
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.className = "w-full h-auto bg-white shadow border border-gray-200";
          canvas.setAttribute("role", "img");
          canvas.setAttribute("aria-label", `Resume preview, page ${number} of ${document_.numPages}`);
          await page.render({ canvas, viewport }).promise;
          canvases.push(canvas);
        }
        // Swapped in one go, so the old preview stays until the new one is ready.
        if (!cancelled) {
          pages.current?.replaceChildren(...canvases);
          setFailed(false);
        }
      } finally {
        task.destroy();
      }
    };
    draw().catch((error) => {
      console.error("PDF preview failed", error);
      if (!cancelled) setFailed(true);
    });
    return () => { cancelled = true; };
  }, [pdf]);

  return (
    <>
      {failed && <p role="alert" className="text-sm text-red-800">The preview could not be drawn. The PDF download still works.</p>}
      <div ref={pages} className="max-h-[80vh] overflow-y-auto space-y-3 rounded-xl" />
    </>
  );
}
