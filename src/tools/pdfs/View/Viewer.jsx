import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

// --- Reusable SVG Icon ---
const IconFile = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
    <path d="M8 13h8" />
    <path d="M8 17h8" />
  </svg>
);

export default function Compress() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const viewerRef = useRef(null);
  const renderTasksRef = useRef(new Map());
  const renderedCanvasesRef = useRef(new Map());

  const [file, setFile] = useState(null);
  const [pdfDocument, setPdfDocument] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const loadFile = (selectedFile) => {
    if (!selectedFile) return;

    const isPdf =
      selectedFile.type === "application/pdf" ||
      selectedFile.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setError("Please select a PDF file.");
      return;
    }

    // Let the effects' cleanup cancel renders and destroy the previous document.
    setPdfDocument(null);
    setPageCount(0);
    setError("");
    setFile(selectedFile);
  };

  // PDF.js parses the document in its own Web Worker.
  useEffect(() => {
    if (!file) return;

    let cancelled = false;
    let loadingTask;

    const openPdf = async () => {
      setIsLoading(true);
      setError("");

      try {
        const data = new Uint8Array(await file.arrayBuffer());
        if (cancelled) return;

        loadingTask = pdfjsLib.getDocument({ data });
        const pdf = await loadingTask.promise;

        if (cancelled) {
          return;
        }

        setPdfDocument(pdf);
        setPageCount(pdf.numPages);
      } catch (err) {
        if (!cancelled) {
          console.error("Could not open PDF:", err);
          setError(
            "Unable to open this PDF. It may be damaged, encrypted, or unsupported."
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    openPdf();

    return () => {
      cancelled = true;

      renderTasksRef.current.forEach((task) => task.cancel());
      renderTasksRef.current.clear();
      loadingTask?.destroy();
    };
  }, [file]);

  // Lazy-render pages near the scroll position. Pages far outside the
  // viewport have their canvas backing stores released to limit memory use.
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!pdfDocument || !viewer || !pageCount) return;

    let disposed = false;

    const renderPage = async (pageNumber, canvas) => {
      if (
        disposed ||
        renderedCanvasesRef.current.has(pageNumber) ||
        renderTasksRef.current.has(pageNumber)
      ) {
        return;
      }

      let renderTask;
      try {
        const page = await pdfDocument.getPage(pageNumber);
        if (disposed || !canvas.isConnected) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const availableWidth = Math.max(280, viewer.clientWidth - 48);
        const scale = Math.min(1.5, availableWidth / baseViewport.width);
        const viewport = page.getViewport({ scale });

        // Cap device pixel ratio to avoid unnecessarily large canvases.
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const context = canvas.getContext("2d", { alpha: false });

        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        renderTask = page.render({
          canvasContext: context,
          viewport,
          transform:
            pixelRatio === 1
              ? null
              : [pixelRatio, 0, 0, pixelRatio, 0, 0],
          background: "#ffffff",
        });

        renderTasksRef.current.set(pageNumber, renderTask);
        await renderTask.promise;

        if (!disposed) {
          renderedCanvasesRef.current.set(pageNumber, canvas);
        }
      } catch (err) {
        if (err?.name !== "RenderingCancelledException") {
          console.error(`Failed to render PDF page ${pageNumber}:`, err);
        }
      } finally {
        if (renderTasksRef.current.get(pageNumber) === renderTask) {
          renderTasksRef.current.delete(pageNumber);
        }
      }
    };

    const releasePage = (pageNumber, canvas) => {
      const renderTask = renderTasksRef.current.get(pageNumber);
      if (renderTask) {
        renderTask.cancel();
        renderTasksRef.current.delete(pageNumber);
      }

      if (renderedCanvasesRef.current.has(pageNumber)) {
        canvas.width = 0;
        canvas.height = 0;
        canvas.style.width = "";
        canvas.style.height = "";
        renderedCanvasesRef.current.delete(pageNumber);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const pageNumber = Number(entry.target.dataset.page);
          const canvas = entry.target.querySelector("canvas");
          if (!canvas) return;

          if (entry.isIntersecting) {
            renderPage(pageNumber, canvas);
          } else {
            releasePage(pageNumber, canvas);
          }
        });
      },
      {
        root: viewer,
        rootMargin: "900px 0px",
        threshold: 0,
      }
    );

    viewer.querySelectorAll("[data-page]").forEach((element) => {
      observer.observe(element);
    });

    return () => {
      disposed = true;
      observer.disconnect();

      renderTasksRef.current.forEach((task) => task.cancel());
      renderTasksRef.current.clear();

      renderedCanvasesRef.current.forEach((canvas) => {
        canvas.width = 0;
        canvas.height = 0;
        canvas.style.width = "";
        canvas.style.height = "";
      });
      renderedCanvasesRef.current.clear();
    };
  }, [pdfDocument, pageCount]);

  const handlePageJump = (event) => {
    const pageNumber = Number(event.target.value);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > pageCount
    ) {
      return;
    }

    viewerRef.current
      ?.querySelector(`[data-page="${pageNumber}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="h-dvh bg-[#0d0d0d] text-[#f5f0eb] flex flex-col overflow-hidden">
      <Helmet>
        <title>Free Local PDF Viewer | Aero Studio</title>
        <meta
          name="description"
          content="View PDF files directly in your browser. Fast, private, and completely local. Your files are never uploaded."
        />
        <link rel="canonical" href="https://aerostudio.xyz/pdf/viewer" />
        <meta
          property="og:image"
          content="https://aerostudio.xyz/og-compress.png"
        />
        <meta
          name="twitter:image"
          content="https://aerostudio.xyz/og-compress.png"
        />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Aero Studio PDF Viewer",
            url: "https://aerostudio.xyz/pdf/viewer",
            description:
              "A local-first PDF viewer that renders documents directly in your browser without uploading files.",
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            browserRequirements: "Requires a modern web browser.",
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "USD",
            },
            creator: {
              "@type": "Organization",
              name: "Aero Studio",
            },
          })}
        </script>
      </Helmet>

      {/* Header */}
      <header className="flex items-center justify-between gap-3 p-4 shrink-0 border-b border-[#222]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label="Go back"
            className="bg-transparent text-[#f5f0eb] cursor-pointer hover:text-[#ff5f1f] transition-colors p-1"
            onClick={() => navigate("/pdf")}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>

          <div className="min-w-0">
            <h1 className="text-[18px] lg:text-[24px] font-medium m-0">
              Viewer
            </h1>
            {file && (
              <p className="text-xs text-[#888] truncate max-w-[45vw]">
                {file.name} · {formatBytes(file.size)}
              </p>
            )}
          </div>
        </div>

        {pageCount > 0 && (
          <div className="flex items-center gap-2 text-sm text-[#aaa]">
            <label htmlFor="page-jump">Page</label>
            <input
              id="page-jump"
              type="number"
              min="1"
              max={pageCount}
              placeholder="1"
              onKeyDown={(event) => {
                if (event.key === "Enter") handlePageJump(event);
              }}
              className="w-16 rounded-md border border-[#333] bg-[#171717] px-2 py-1 text-[#f5f0eb]"
            />
            <span>of {pageCount}</span>
          </div>
        )}

        {file && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="shrink-0 rounded-lg border border-[#333] px-3 py-2 text-sm hover:border-[#ff5f1f] hover:text-[#ff5f1f] transition-colors"
          >
            Open another
          </button>
        )}
      </header>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(event) => {
          loadFile(event.target.files?.[0]);
          // Allows selecting the same PDF again.
          event.target.value = "";
        }}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex p-4 min-h-0">
        <main className="flex-1 flex flex-col min-h-0 border border-[#222] bg-[#121212] rounded-[18px] overflow-hidden relative">
          {!file ? (
            <div
              className="flex flex-col items-center justify-center text-center p-6 w-full h-full cursor-pointer hover:bg-[#151515] transition-colors"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                loadFile(event.dataTransfer.files?.[0]);
              }}
            >
              <div className="w-16 h-16 rounded-full bg-[#1a1a1a] flex items-center justify-center mb-4 text-[#ff5f1f]">
                <IconFile />
              </div>
              <p className="text-lg font-medium text-[#f5f0eb] mb-2">
                Tap or Drop to Add File
              </p>
              <p className="text-sm text-[#777]">
                Select a PDF to view it. It stays on your device.
              </p>
            </div>
          ) : (
            <div
              ref={viewerRef}
              className="flex-1 min-h-0 w-full overflow-y-auto bg-[#0f0f0f] px-3 py-6 sm:px-6"
            >
              {isLoading && (
                <p className="text-center text-sm text-[#aaa] py-8">
                  Opening PDF...
                </p>
              )}

              {error && (
                <div className="max-w-lg mx-auto my-8 rounded-xl border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-300">
                  {error}
                </div>
              )}

              {pdfDocument &&
                Array.from({ length: pageCount }, (_, index) => (
                  <section
                    key={`${file.name}-${index + 1}`}
                    data-page={index + 1}
                    className="mx-auto mb-6 flex min-h-[500px] w-full max-w-5xl flex-col items-center justify-center"
                  >
                    <div className="mb-2 text-xs text-[#777]">
                      Page {index + 1} of {pageCount}
                    </div>
                    <div className="flex min-h-[450px] w-full items-center justify-center overflow-hidden rounded-sm bg-white shadow-2xl">
                      <canvas
                        aria-label={`PDF page ${index + 1}`}
                        className="block max-w-full"
                      />
                    </div>
                  </section>
                ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
