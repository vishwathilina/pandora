"use client";

import { motion } from "framer-motion";

const BLOB_RADII = [
  "62% 38% 55% 45% / 45% 55% 45% 55%",
  "45% 55% 40% 60% / 55% 45% 60% 40%",
  "55% 45% 60% 40% / 40% 60% 45% 55%",
];

export function RockNode({
  title,
  timestamp,
  active,
  align,
  index,
  onSelect,
  onDelete,
}: {
  title: string;
  timestamp: string;
  active: boolean;
  align: "left" | "right";
  index: number;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const radius = BLOB_RADII[index % BLOB_RADII.length];

  return (
    <div className={`flex w-full ${align === "left" ? "justify-start" : "justify-end"}`}>
      <motion.div
        className="group relative w-[78%]"
        style={{ animationDelay: `${(index % 4) * 0.6}s` }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: index * 0.03 }}
      >
        <button
          type="button"
          onClick={onSelect}
          className={`animate-drift relative block w-full border px-4 py-3 text-left transition ${
            active
              ? "border-glow bg-glow/15 shadow-[0_0_30px_rgba(53,230,196,0.25)]"
              : "border-mist/10 bg-teal/25 hover:border-mist/30 hover:bg-teal/35"
          }`}
          style={{ borderRadius: radius, animationDelay: `${(index % 5) * 0.4}s` }}
        >
          <p
            className={`truncate font-display text-sm ${active ? "text-glow" : "text-mist/80"}`}
            title={title}
          >
            {title}
          </p>
          <p className="mt-0.5 text-[10px] uppercase tracking-wide text-mist/35">{timestamp}</p>
        </button>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
          className="absolute -right-2 -top-2 hidden h-6 w-6 items-center justify-center rounded-full border border-mist/20 bg-abyss text-xs text-mist/50 hover:border-bio-pink hover:text-bio-pink group-hover:flex"
          aria-label="Remove expedition"
        >
          ×
        </button>
      </motion.div>
    </div>
  );
}
