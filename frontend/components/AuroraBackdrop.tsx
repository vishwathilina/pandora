import Image from "next/image";

export function AuroraBackdrop() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      <Image
        src="/images/background_vines_7eb5904b.jpeg"
        alt=""
        fill
        priority
        className="object-cover opacity-30"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-abyss/40 via-abyss/80 to-abyss" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(53,230,196,0.12),transparent_60%)]" />
    </div>
  );
}
