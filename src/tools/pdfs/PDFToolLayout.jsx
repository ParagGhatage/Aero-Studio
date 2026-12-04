import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";

export default function PDFToolLayout({ title, description, children }) {
  const navigate = useNavigate();

  return (
    <div className="min-h-full bg-[#0d0d0d] px-4 py-5 text-[#f5f0eb] sm:px-6 sm:py-7">
      <Helmet>
        <title>{title} | Aero Studio</title>
        <meta
          name="description"
          content={`${description} Your files stay on your device.`}
        />
      </Helmet>

      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-6 flex items-center gap-3 sm:mb-8">
          <button
            type="button"
            aria-label="Back to PDF tools"
            onClick={() => navigate("/pdf")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2a2a2a] bg-[#141414] text-[#aaa] transition-colors hover:border-[#ff5f1f] hover:text-[#ff5f1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5f1f]"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold sm:text-2xl">
              {title}
            </h1>
            <p className="mt-1 text-xs text-[#777] sm:text-sm">
              {description}
            </p>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
