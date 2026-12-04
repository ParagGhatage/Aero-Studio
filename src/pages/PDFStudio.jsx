import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

const TOOLS = [
  {id:"view",
    name: "PDF Viewer",
    shortName: "Viewer",
    status: "ready",
    description:
      "Open and read local PDF files with page navigation, zoom, and text search.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect
          x="4"
          y="2"
          width="16"
          height="22"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M20 6 L24 10 L24 26 H8 V24"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <line
          x1="8"
          y1="10"
          x2="16"
          y2="10"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1="8"
          y1="14"
          x2="16"
          y2="14"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1="8"
          y1="18"
          x2="13"
          y2="18"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "merge",
    name: "PDF Merger",
    shortName: "Merge",
    status: "ready",
    description:
      "Combine multiple PDF files into one document and arrange their order.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect
          x="3"
          y="4"
          width="10"
          height="14"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <rect
          x="15"
          y="4"
          width="10"
          height="14"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M8 22 H20 M14 18 V22"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M20 24 L24 24 M22 22 L22 26"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {id:"split",
    name: "Splitter",
    shortName: "Split",
    status: "ready",
    description:
      "Extract page ranges from a PDF into separate downloadable files.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect
          x="7"
          y="2"
          width="14"
          height="18"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M7 13 H21"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeDasharray="2 1.5"
        />
        <path
          d="M4 22 L8 26 M24 22 L20 26"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {id:"extract",
    name: "Text Extract",
    shortName: "Extract",
    status: "soon",
    description:
      "Pull all text content out of a PDF for copying, searching or further processing.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect
          x="4"
          y="4"
          width="14"
          height="18"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <line
          x1="7"
          y1="9"
          x2="15"
          y2="9"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1="7"
          y1="13"
          x2="15"
          y2="13"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1="7"
          y1="17"
          x2="12"
          y2="17"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M20 14 H26 M23 11 V17"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
];

function ToolCard({ tool }) {
  const ready = tool.status === "ready";

  return (
    <div
      className={`relative p-8 rounded-[24px] border transition-all duration-300 flex flex-col h-full ${
        ready
          ? "group cursor-pointer bg-[#111] border-[#222] hover:bg-[rgba(255,95,31,0.04)] hover:border-[#ff5f1f] hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(255,95,31,0.08)]"
          : "cursor-default bg-[#111] border-[#1a1a1a] opacity-50"
      }`}
    >
      <span
        className={`absolute top-6 right-6 text-[11px] font-bold tracking-widest uppercase px-3 py-1 rounded-full border ${
          ready
            ? "border-[#FF5F1F]/30 text-[#ff5f1f] bg-[#ff5f1f]/10"
            : "border-[#333] text-[#666] bg-transparent"
        }`}
      >
        {ready ? "Ready" : "Soon"}
      </span>

      <div
        className={`w-16 h-16 rounded-[18px] border flex items-center justify-center mb-6 transition-all duration-300 ${
          ready
            ? "border-[#333] text-[#888] bg-[#161616] group-hover:border-[#ff5f1f]/50 group-hover:text-[#ff5f1f] group-hover:bg-[#ff5f1f]/10"
            : "border-[#222] text-[#555] bg-[#161616]"
        }`}
      >
        <div className="w-8 h-8">{tool.icon}</div>
      </div>

      <div className="text-[20px] font-semibold text-[#F5F0EB] mb-3">
        {tool.name}
      </div>

      <div className="text-[14px] text-[#888] leading-[1.6]">
        {tool.description}
      </div>
    </div>
  );
}

export default function PDFHub() {
  const navigate = useNavigate();

  return (
    <div className="bg-[#0D0D0D] min-h-dvh font-body text-[#F5F0EB] px-6 py-8 md:px-10">
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
        <title>PDF Tools | Aero Studio</title>
      </Helmet>
      {/* Top Navigation */}
      <div className="flex items-center gap-3 mb-10">
        <button
          onClick={() => navigate(-1)}
          className="bg-transparent border-[0.5px] border-[#2A2A2A] text-[#888] px-3.5 py-1.75 rounded-lg text-xs cursor-pointer flex items-center gap-1.5 transition-colors duration-150 hover:text-[#F5F0EB] hover:border-[#444]"
        >
          ← Back
        </button>
        <span className="text-xs text-[#3A3A3A] tracking-[0.06em]">
          Aero <span className="text-[#666]"> / PDF</span>
        </span>
      </div>

      {/* Page Header */}
      <div className="mb-10">
        <div className="text-[10px] tracking-[0.2em] uppercase text-[#4ECDC4] mb-2 flex items-center gap-1.5 font-display">
          <span className="w-1.25 h-1.25 rounded-full bg-[#4ECDC4]" />
          Documents
        </div>
        <div className="text-[28px] font-light tracking-[-0.01em] text-[#F5F0EB] mb-1.5 font-display">
          PDF
        </div>
        <div className="text-[13px] text-[#555]">
          View, merge, and split PDFs locally. Your files stay on your device.
        </div>
      </div>

      {/* Divider */}
      <div className="h-[0.5px] bg-[#1E1E1E] my-8" />

      <div className="text-[10px] tracking-[0.18em] uppercase text-[#3A3A3A] mb-4 font-display">
        PDF Tools
      </div>

      {/* Mobile App Drawer */}
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-y-8 gap-x-4 pt-4 md:hidden">
        {TOOLS.map((t) => (
          <div
            key={t.id}
            className={`flex flex-col items-center select-none ${t.status === "ready" ? "cursor-pointer active:scale-95 transition-transform" : "opacity-40"}`}
            onClick={
              t.status === "ready" ? () => navigate(`/pdf/${t.id}`) : undefined
            }
          >
            <div className="relative w-[72px] h-[72px] rounded-[18px] bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center mb-2.5 shadow-lg">
              <div className="w-8 h-8 text-[#f5f0eb]">{t.icon}</div>
              {t.status !== "ready" && (
                <span className="absolute -top-2 -right-2 bg-[#222] border border-[#333] text-[#aaa] text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                  SOON
                </span>
              )}
            </div>
            <span className="text-[13px] font-medium text-[#ccc] tracking-wide">
              {t.shortName}
            </span>
          </div>
        ))}
      </div>

      {/* Desktop Dashboard Cards */}
      <div className="hidden md:grid grid-cols-2 lg:grid-cols-4 gap-5 pb-4">
        {TOOLS.map((t) => (
          <div
            key={t.id}
            onClick={
              t.status === "ready" ? () => navigate(`/pdf/${t.id}`) : undefined
            }
          >
            <ToolCard tool={t} />
          </div>
        ))}
      </div>
    </div>
  );
}
