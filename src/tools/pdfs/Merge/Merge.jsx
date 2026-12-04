import { useRef, useState } from "react";
import PDFDropzone from "../PDFDropzone";
import PDFToolLayout from "../PDFToolLayout";
import {
  downloadBlob,
  formatBytes,
  isPdfFile,
  safePdfFileName,
} from "../pdfUtils";

const MergeIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M8 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M16 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M8 12h8m-4-4 4 4-4 4" />
  </svg>
);

export default function Merge() {
  const nextId = useRef(0);
  const draggedFileId = useRef(null);
  const lastDropTargetId = useRef(null);
  const [keyboardDraggedFileId, setKeyboardDraggedFileId] = useState(null);
  const [files, setFiles] = useState([]);
  const [outputName, setOutputName] = useState("merged-document.pdf");
  const [result, setResult] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const [draggingId, setDraggingId] = useState(null);
  const [announcement, setAnnouncement] = useState("");

  const addFiles = (selectedFiles) => {
    const pdfFiles = selectedFiles.filter(isPdfFile);
    const rejectedCount = selectedFiles.length - pdfFiles.length;

    if (rejectedCount) {
      setError(
        `${rejectedCount} non-PDF ${rejectedCount === 1 ? "file was" : "files were"} ignored. Choose PDF files only.`
      );
    } else {
      setError("");
    }

    if (pdfFiles.length) {
      setFiles((currentFiles) => [
        ...currentFiles,
        ...pdfFiles.map((file) => ({
          id: nextId.current++,
          file,
        })),
      ]);
      setResult(null);
    }
  };

  const moveFile = (sourceId, targetId) => {
    const sourceFile = files.find((entry) => entry.id === sourceId);
    const targetIndex = files.findIndex((entry) => entry.id === targetId);
    if (!sourceFile || targetIndex < 0) return;

    setFiles((currentFiles) => {
      const reordered = [...currentFiles];
      const sourceIndex = reordered.findIndex((entry) => entry.id === sourceId);
      const currentTargetIndex = reordered.findIndex(
        (entry) => entry.id === targetId
      );
      if (
        sourceIndex < 0 ||
        currentTargetIndex < 0 ||
        sourceIndex === currentTargetIndex
      ) {
        return currentFiles;
      }

      const [movedFile] = reordered.splice(sourceIndex, 1);
      reordered.splice(currentTargetIndex, 0, movedFile);
      return reordered;
    });
    setAnnouncement(
      `Moved ${sourceFile.file.name} to position ${targetIndex + 1}.`
    );
    setResult(null);
  };

  const startDragging = (id, event) => {
    if (isProcessing || event.button !== 0) return;
    draggedFileId.current = id;
    lastDropTargetId.current = id;
    setDraggingId(id);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const dragOverFile = (event) => {
    const sourceId = draggedFileId.current;
    if (sourceId === null) return;

    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest("[data-pdf-file-id]");
    const targetId = target
      ? Number(target.getAttribute("data-pdf-file-id"))
      : null;

    if (
      targetId !== null &&
      Number.isFinite(targetId) &&
      targetId !== sourceId &&
      targetId !== lastDropTargetId.current
    ) {
      lastDropTargetId.current = targetId;
      moveFile(sourceId, targetId);
    }
  };

  const endDragging = () => {
    draggedFileId.current = null;
    lastDropTargetId.current = null;
    setDraggingId(null);
  };

  const removeFile = (id) => {
    setFiles((currentFiles) => currentFiles.filter((entry) => entry.id !== id));
    setResult(null);
    setError("");
    if (keyboardDraggedFileId === id) {
      setKeyboardDraggedFileId(null);
      setDraggingId(null);
    }
  };

  const mergeFiles = async () => {
    if (files.length < 2) {
      setError("Add at least two PDF files to merge.");
      return;
    }

    setIsProcessing(true);
    setError("");
    setResult(null);

    let activeFile = files[0].file;
    try {
      const { PDFDocument } = await import("pdf-lib");
      const mergedPdf = await PDFDocument.create();
      for (const entry of files) {
        activeFile = entry.file;
        const sourcePdf = await PDFDocument.load(await entry.file.arrayBuffer());
        const copiedPages = await mergedPdf.copyPages(
          sourcePdf,
          sourcePdf.getPageIndices()
        );
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const bytes = await mergedPdf.save();
      setResult(
        new Blob([bytes], {
          type: "application/pdf",
        })
      );
    } catch (mergeError) {
      console.error("Could not merge PDF files:", mergeError);
      setError(
        `Could not merge “${activeFile.name}”. The file may be damaged, encrypted, or unsupported.`
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <PDFToolLayout
      title="PDF Merger"
      description="Combine PDFs in your chosen order."
    >
      <div className="space-y-5">
        <PDFDropzone
          multiple
          disabled={isProcessing}
          onFiles={addFiles}
          title="Add PDFs"
          description="Drop files here or browse"
        />

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-900/60 bg-red-950/30 p-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
          <section className="min-w-0 rounded-2xl border border-[#242424] bg-[#111] p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-[#eee]">Files</h2>
              <span className="rounded-full border border-[#333] px-3 py-1 text-xs text-[#aaa]">
                {files.length} {files.length === 1 ? "file" : "files"}
              </span>
            </div>

            {files.length === 0 ? (
              <div className="rounded-xl border border-[#222] bg-[#0d0d0d] px-4 py-8 text-center text-sm text-[#666]">
                Add PDFs to start
              </div>
            ) : (
              <ol className="space-y-2">
                {files.map(({ id, file }, index) => (
                  <li
                    key={id}
                    data-pdf-file-id={id}
                    className={`flex min-w-0 items-center gap-3 rounded-xl border bg-[#151515] p-3 transition-colors ${
                      draggingId === id
                        ? "border-[#ff5f1f] opacity-60"
                        : "border-[#292929]"
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ff5f1f]/10 text-xs font-semibold text-[#ff5f1f]">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#ddd]">
                        {file.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#777]">
                        {formatBytes(file.size)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Drag ${file.name} to reorder`}
                        aria-pressed={keyboardDraggedFileId === id}
                        disabled={isProcessing}
                        onPointerDown={(event) => startDragging(id, event)}
                        onPointerMove={dragOverFile}
                        onPointerUp={endDragging}
                        onPointerCancel={endDragging}
                        onLostPointerCapture={endDragging}
                        onKeyDown={(event) => {
                          if (event.key === " " && keyboardDraggedFileId === null) {
                            event.preventDefault();
                            setKeyboardDraggedFileId(id);
                            setDraggingId(id);
                            setAnnouncement(
                              `Picked up ${file.name}. Use Up or Down to move it, then press Space to drop it.`
                            );
                            return;
                          }

                          if (
                            event.key === " " &&
                            keyboardDraggedFileId === id
                          ) {
                            event.preventDefault();
                            setKeyboardDraggedFileId(null);
                            setDraggingId(null);
                            setAnnouncement(`Dropped ${file.name}.`);
                            return;
                          }

                          if (keyboardDraggedFileId === id) {
                            const direction =
                              event.key === "ArrowUp"
                                ? -1
                                : event.key === "ArrowDown"
                                  ? 1
                                  : 0;
                            if (direction) {
                              event.preventDefault();
                              const currentIndex = files.findIndex(
                                (entry) => entry.id === id
                              );
                              const target = files[currentIndex + direction];
                              if (target) moveFile(id, target.id);
                            }
                          }
                        }}
                        className="flex h-9 w-9 touch-none items-center justify-center rounded-lg border border-[#333] text-[#999] hover:border-[#ff5f1f] hover:text-[#ff5f1f] disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 18 18"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <circle cx="5" cy="4" r="1" />
                          <circle cx="5" cy="9" r="1" />
                          <circle cx="5" cy="14" r="1" />
                          <circle cx="11" cy="4" r="1" />
                          <circle cx="11" cy="9" r="1" />
                          <circle cx="11" cy="14" r="1" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${file.name}`}
                        disabled={isProcessing}
                        onClick={() => removeFile(id)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#333] text-[#aaa] hover:border-red-500 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        ×
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            <p className="sr-only" aria-live="polite">
              {announcement}
            </p>
          </section>

          <aside className="h-fit rounded-2xl border border-[#242424] bg-[#111] p-4 sm:p-5">
            <h2 className="font-semibold text-[#eee]">Output</h2>
            <label
              htmlFor="merged-file-name"
              className="mt-4 block text-xs font-medium text-[#aaa]"
            >
              Name
            </label>
            <input
              id="merged-file-name"
              value={outputName}
              onChange={(event) => setOutputName(event.target.value)}
              disabled={isProcessing}
              className="mt-2 min-h-11 w-full rounded-xl border border-[#333] bg-[#0d0d0d] px-3 text-sm text-[#eee] outline-none focus:border-[#ff5f1f] disabled:opacity-50"
            />
            <button
              type="button"
              disabled={files.length < 2 || isProcessing}
              onClick={mergeFiles}
              className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#ff5f1f] px-4 py-3 text-sm font-semibold text-black transition-colors hover:bg-[#ff7845] disabled:cursor-not-allowed disabled:bg-[#48271b] disabled:text-[#99715f]"
            >
              <MergeIcon />
              {isProcessing ? "Merging PDFs..." : "Merge PDFs"}
            </button>

            {result && (
              <div
                aria-live="polite"
                className="mt-4 rounded-xl border border-emerald-900/60 bg-emerald-950/20 p-3"
              >
                <p className="text-sm font-medium text-emerald-300">
                  Your merged PDF is ready
                </p>
                <p className="mt-1 text-xs text-[#888]">
                  {formatBytes(result.size)}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    downloadBlob(result, safePdfFileName(outputName))
                  }
                  className="mt-3 min-h-11 w-full rounded-lg border border-emerald-800 px-3 py-2 text-sm font-medium text-emerald-300 transition-colors hover:bg-emerald-950/50"
                >
                  Download PDF
                </button>
              </div>
            )}
          </aside>
        </div>

      </div>
    </PDFToolLayout>
  );
}