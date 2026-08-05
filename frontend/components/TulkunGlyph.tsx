import type { CSSProperties } from "react";

export function TulkunGlyph({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 200 120"
      className={className}
      style={style}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M12 68C22 40 55 20 100 20c40 0 68 16 82 34-10 4-24 6-34 4 8 10 10 22 6 30-10-6-20-16-26-24-14 10-34 16-56 16-40 0-72-14-60-32z"
        fill="currentColor"
        opacity="0.9"
      />
      <path
        d="M150 54c10-6 24-8 34-4-8 12-22 20-34 22 2-6 2-12 0-18z"
        fill="currentColor"
        opacity="0.7"
      />
      <circle cx="150" cy="46" r="10" fill="currentColor" opacity="0.15" />
      <circle cx="60" cy="60" r="3" className="fill-glow" />
      <circle cx="80" cy="50" r="2" className="fill-glow" />
      <circle cx="100" cy="66" r="2.5" className="fill-glow" />
      <circle cx="40" cy="70" r="2" className="fill-glow" />
    </svg>
  );
}
