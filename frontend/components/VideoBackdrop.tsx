export function VideoBackdrop({ src }: { src: string }) {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-abyss">
      <video
        className="h-full w-full object-cover"
        src={src}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-abyss/50 via-abyss/40 to-abyss" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_10%,rgba(53,230,196,0.14),transparent_60%)]" />
    </div>
  );
}
