"use client";

import { useState } from "react";
import type { Citation } from "@/lib/types";

export function CitationsList({ citations }: { citations: Citation[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (citations.length === 0) return null;

  return (
    <div className="mt-3 border-t border-mist/10 pt-3">
      <p className="mb-2 text-[10px] uppercase tracking-wide text-mist/35">
        Sources ({citations.length})
      </p>
      <div className="flex flex-wrap gap-2">
        {citations.map((citation) => (
          <div key={citation.tag} className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setExpanded((current) => (current === citation.tag ? null : citation.tag))}
              className="flex items-center gap-1.5 rounded-full border border-glow/20 bg-glow/5 px-2.5 py-1 text-xs text-glow/90 transition hover:bg-glow/10"
            >
              <span className="font-display">[{citation.tag}]</span>
              <span className="max-w-[10rem] truncate text-mist/70">{citation.document}</span>
              {citation.page && <span className="text-mist/40">p.{citation.page}</span>}
            </button>

            {expanded === citation.tag && (
              <div className="mt-2 max-w-sm rounded-xl border border-mist/10 bg-abyss/60 p-3 text-xs text-mist/60">
                <div className="mb-1 flex flex-wrap gap-1">
                  {citation.evidence_labels.length > 0 ? (
                    citation.evidence_labels.map((label) => (
                      <span
                        key={label}
                        className="rounded-full border border-amber/30 bg-amber/10 px-2 py-0.5 text-[10px] text-amber"
                      >
                        {label}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-full border border-mist/15 px-2 py-0.5 text-[10px] text-mist/40">
                      unlabeled
                    </span>
                  )}
                  <span className="rounded-full border border-mist/15 px-2 py-0.5 text-[10px] text-mist/40">
                    relevance {citation.relevance_score.toFixed(3)}
                  </span>
                </div>
                {citation.section && (
                  <p className="mb-1 text-mist/50">
                    Section: <span className="text-mist/70">{citation.section}</span>
                  </p>
                )}
                <p className="italic text-mist/60">&ldquo;{citation.excerpt}&rdquo;</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
