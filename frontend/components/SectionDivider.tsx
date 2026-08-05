import Image from "next/image";

export function SectionDivider({ className }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center opacity-60 ${className ?? ""}`}>
      <Image
        src="/images/avatar_quote_divider_c2ed0c85.svg"
        alt=""
        width={140}
        height={44}
        className="[filter:invert(1)_brightness(1.6)_sepia(1)_hue-rotate(120deg)_saturate(3)]"
      />
    </div>
  );
}
