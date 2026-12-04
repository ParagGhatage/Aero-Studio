import { useState } from "react";
import PDFDropzone from "../PDFDropzone";
import PDFToolLayout from "../PDFToolLayout";
import {
  downloadBlob,
  formatBytes,
  isPdfFile,
  parsePageRanges,
  safePdfFileName,
} from "../pdfUtils";

export default function Split() {
  const [file, setFile] = useState(null);
  const [sourcePdf, setSourcePdf] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangesInput, setRangesInput] = useState("");
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const [rangeError, setRangeError] = useState("");

  const loadFile = async (selectedFiles) => {
    if (!selectedFiles.length) return;
    const selectedFile = selectedFiles[0];

    if (!isPdfFile(selectedFile)) {
      setError("Choose a PDF file to split.");
      return;
    }

    if (selectedFiles.length > 1) {
      setError("Only the first selected PDF was opened.");
    } else {
      setError("");
    }

    setRangeError("");
    setFile(null);
    setSourcePdf(null);
    setPageCount(0);
    setRangesInput("");
    setResults([]);
    setIsLoading(true);

    try {
      const { PDFDocument } = await import("pdf-lib");
      const pdf = await PDFDocument.load(await selectedFile.arrayBuffer());
      setFile(selectedFile);
      setSourcePdf(pdf);
      setPageCount(pdf.getPageCount());
    } catch (loadError) {
      console.error("Could not open PDF for splitting:", loadError);
      setError(
        "Unable to open this PDF. It may be damaged, encrypted, or unsupported."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const createParts = async () => {
    if (!sourcePdf || !file) return;

    let pageRanges;
    try {
      pageRanges = parsePageRanges(rangesInput, pageCount);
    } catch (rangeError) {
      setRangeError(rangeError.message);
      return;
    }

    setIsProcessing(true);
    setError("");
    setResults([]);

    try {
      const { PDFDocument } = await import("pdf-lib");
      const outputs = [];
      const originalName = file.name.replace(/\.pdf$/i, "");

      for (const pagesInPart of pageRanges) {
        const outputPdf = await PDFDocument.create();
        const copiedPages = await outputPdf.copyPages(
          sourcePdf,
          pagesInPart.map((pageNumber) => pageNumber - 1)
        );
        copiedPages.forEach((page) => outputPdf.addPage(page));

        const bytes = await outputPdf.save();
        const firstPage = pagesInPart[0];
        const lastPage = pagesInPart[pagesInPart.length - 1];
        const pageLabel =
          firstPage === lastPage
            ? `page-${firstPage}`
            : `pages-${firstPage}-${lastPage}`;

        outputs.push({
          name: safePdfFileName(`${originalName}-${pageLabel}`),
          pageCount: pagesInPart.length,
          blob: new Blob([bytes], { type: "application/pdf" }),
        });
      }

      setResults(outputs);
    } catch (splitError) {
      console.error("Could not split PDF:", splitError);
      setError(
        "Could not create the selected PDF parts. Try a smaller page range or another file."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const busy = isLoading || isProcessing;

  return (
    <PDFToolLayout
      title="PDF Splitter"
      description="Split pages into separate PDFs."
    >
      <div className="mx-auto max-w-3xl space-y-4">
        <PDFDropzone
          disabled={busy}
          onFiles={loadFile}
          title={file ? "Replace PDF" : "Choose PDF"}
          description="Drop or browse"
        />

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-900/60 bg-red-950/30 p-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        {isLoading && (
          <p
            role="status"
            className="rounded-xl border border-[#292929] bg-[#111] p-4 text-sm text-[#aaa]"
          >
            Opening PDF...
          </p>
        )}

        {file && sourcePdf && (
          <section className="rounded-2xl border border-[#242424] bg-[#111] p-4 sm:p-5">
            <div className="mb-4 flex min-w-0 items-center justify-between gap-3 border-b border-[#252525] pb-4">
              <div className="min-w-0">
                <h2 className="truncate font-medium text-[#eee]" title={file.name}>
                  {file.name}
                </h2>
                <p className="mt-1 text-sm text-[#888]">
                  {pageCount} {pageCount === 1 ? "page" : "pages"} ·{" "}
                  {formatBytes(file.size)}
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-[#ff5f1f]/10 px-2.5 py-1.5 text-xs font-medium text-[#ff9a70]">
                PDF
              </span>
            </div>

            <label
              htmlFor="pdf-page-ranges"
              className="block text-sm font-medium text-[#eee]"
            >
              Page ranges <span className="text-[#888]">(1–{pageCount})</span>
            </label>
            <input
              id="pdf-page-ranges"
              value={rangesInput}
              onChange={(event) => {
                setRangesInput(event.target.value);
                setError("");
                setRangeError("");
                setResults([]);
              }}
              disabled={busy}
              placeholder="1-3, 5, 8-10"
              aria-describedby="range-help range-error"
              aria-invalid={Boolean(rangeError)}
              className="mt-2 min-h-12 w-full rounded-xl border border-[#333] bg-[#0d0d0d] px-3 text-base text-[#eee] outline-none placeholder:text-[#666] focus-visible:border-[#ff5f1f] focus-visible:ring-2 focus-visible:ring-[#ff5f1f]/40 disabled:opacity-50"
            />
            <p id="range-help" className="mt-2 text-xs text-[#888]">
              Each comma-separated range makes a separate PDF.
            </p>
            <p
              id="range-error"
              role="alert"
              className={`mt-2 text-sm text-red-300 ${rangeError ? "" : "sr-only"}`}
            >
              {rangeError}
            </p>
            <button
              type="button"
              disabled={busy || !rangesInput.trim()}
              onClick={createParts}
              className="mt-4 min-h-12 w-full rounded-xl bg-[#ff5f1f] px-4 py-3 text-sm font-semibold text-black transition-colors hover:bg-[#ff7845] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb18e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111] disabled:cursor-not-allowed disabled:bg-[#48271b] disabled:text-[#99715f]"
            >
              <span aria-live="polite">
                {isProcessing ? "Splitting…" : "Split PDF"}
              </span>
            </button>
          </section>
        )}

        {results.length > 0 && (
          <section
            className="rounded-2xl border border-[#242424] bg-[#111] p-4 sm:p-5"
          >
            <h2
              role="status"
              aria-live="polite"
              className="mb-4 font-semibold text-emerald-300"
            >
              {results.length} {results.length === 1 ? "part" : "parts"} ready
            </h2>
            <ul className="space-y-2">
              {results.map((result) => (
                <li
                  key={result.name}
                  className="flex min-w-0 flex-col gap-3 rounded-xl border border-[#292929] bg-[#151515] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="break-all text-sm font-medium text-[#ddd]">
                      {result.name}
                    </p>
                    <p className="mt-1 text-xs text-[#777]">
                      {result.pageCount}{" "}
                      {result.pageCount === 1 ? "page" : "pages"} ·{" "}
                      {formatBytes(result.blob.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Download ${result.name}`}
                    onClick={() => downloadBlob(result.blob, result.name)}
                    className="min-h-11 shrink-0 rounded-lg border border-[#3b3b3b] px-4 py-2 text-sm font-medium text-[#eee] transition-colors hover:border-[#ff5f1f] hover:text-[#ff5f1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5f1f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#151515]"
                  >
                    Download
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </PDFToolLayout>
  );
}
