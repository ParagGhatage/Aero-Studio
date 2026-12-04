export const isPdfFile = (file) =>
  file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

export const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const safePdfFileName = (name) => {
  const baseName = name.replace(/\.pdf$/i, "").trim();
  const safeName = baseName.replace(/[<>:"/\\|?*]/g, "-");
  return `${safeName || "document"}.pdf`;
};

export const downloadBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const parsePageRanges = (value, pageCount) => {
  const parts = value.split(",").map((part) => part.trim());
  if (!value.trim() || parts.some((part) => !part)) {
    throw new Error("Enter one or more page numbers or ranges.");
  }

  const usedPages = new Set();
  return parts.map((part) => {
    const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) {
      throw new Error(`“${part}” is not a valid page number or range.`);
    }

    const start = Number(match[1]);
    const end = Number(match[2] ?? match[1]);
    if (start < 1 || end < start || end > pageCount) {
      throw new Error(
        `“${part}” must be between pages 1 and ${pageCount}, with the first page no greater than the last.`
      );
    }

    const pages = [];
    for (let page = start; page <= end; page += 1) {
      if (usedPages.has(page)) {
        throw new Error(`Page ${page} is included more than once.`);
      }
      usedPages.add(page);
      pages.push(page);
    }
    return pages;
  });
};
