import { useId, useRef, useState } from "react";

export default function PDFDropzone({
  multiple = false,
  disabled = false,
  onFiles,
  title,
  description,
}) {
  const inputRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={(event) => {
        const nextTarget = event.relatedTarget;
        if (
          !(nextTarget instanceof Node) ||
          !event.currentTarget.contains(nextTarget)
        ) {
          setIsDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        if (!disabled) onFiles(Array.from(event.dataTransfer.files));
      }}
      role="group"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className={`rounded-2xl border border-dashed p-5 text-center transition-colors sm:p-8 ${
        isDragging
          ? "border-[#ff5f1f] bg-[#ff5f1f]/[0.06]"
          : "border-[#333] bg-[#111]"
      } ${disabled ? "opacity-60" : ""}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple={multiple}
        disabled={disabled}
        className="hidden"
        onChange={(event) => {
          onFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#333] bg-[#1a1a1a] text-[#ff5f1f]">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h8" />
        </svg>
      </div>
      <p id={titleId} className="font-medium text-[#eee]">
        {title}
      </p>
      <p id={descriptionId} className="mt-1 text-sm text-[#777]">
        {description}
      </p>
      <button
        type="button"
        aria-label={`Choose ${multiple ? "PDF files" : "a PDF file"}`}
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="mt-4 min-h-11 rounded-xl border border-[#3b3b3b] bg-[#1a1a1a] px-5 py-2.5 text-sm font-medium text-[#eee] transition-colors hover:border-[#ff5f1f] hover:text-[#ff5f1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5f1f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111] disabled:cursor-not-allowed disabled:opacity-50"
      >
        Choose {multiple ? "PDFs" : "a PDF"}
      </button>
    </div>
  );
}
