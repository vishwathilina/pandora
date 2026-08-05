"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { getSoulAnimal } from "@/lib/soul-animals";
import { TulkunGlyph } from "@/components/TulkunGlyph";
import type { SoulAnimal } from "@/lib/types";

export type AvatarState = "idle" | "listening" | "thinking" | "speaking";

const STATE_LABEL: Record<AvatarState, string> = {
  idle: "resting nearby",
  listening: "listening",
  thinking: "searching the currents of memory",
  speaking: "sharing what it knows",
};

export function SoulAnimalAvatar({
  soulAnimal,
  state = "idle",
  size = 160,
}: {
  soulAnimal: SoulAnimal;
  state?: AvatarState;
  size?: number;
}) {
  const meta = getSoulAnimal(soulAnimal);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <motion.div
          className="absolute inset-0 rounded-full blur-2xl"
          style={{ backgroundColor: meta.accent }}
          animate={{
            opacity: state === "idle" ? [0.25, 0.45, 0.25] : state === "thinking" ? [0.3, 0.6, 0.3] : [0.4, 0.8, 0.4],
            scale: state === "speaking" ? [1, 1.15, 1] : [1, 1.05, 1],
          }}
          transition={{
            duration: state === "speaking" ? 0.9 : state === "thinking" ? 1.6 : 3.2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        <motion.div
          className="absolute rounded-full border"
          style={{ borderColor: meta.accent, width: size * 0.92, height: size * 0.92 }}
          animate={{
            scale: state === "listening" ? [1, 1.12, 1] : [1, 1.04, 1],
            opacity: [0.5, 0.9, 0.5],
          }}
          transition={{ duration: state === "listening" ? 1.1 : 2.6, repeat: Infinity, ease: "easeInOut" }}
        />

        {state === "thinking" && (
          <motion.div
            className="absolute rounded-full border border-dashed"
            style={{ borderColor: meta.accent, width: size * 1.05, height: size * 1.05 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
          />
        )}

        <motion.div
          className="relative z-10 animate-drift"
          style={{ width: size * 0.85, height: size * 0.85 }}
          animate={state === "speaking" ? { scale: [1, 1.04, 1] } : undefined}
          transition={{ duration: 0.6, repeat: state === "speaking" ? Infinity : 0 }}
        >
          {meta.image ? (
            <Image
              src={meta.image}
              alt={meta.name}
              fill
              className="object-contain drop-shadow-[0_0_18px_rgba(53,230,196,0.45)]"
              sizes={`${size}px`}
              priority
            />
          ) : (
            <TulkunGlyph className="h-full w-full" style={{ color: meta.accent }} />
          )}
        </motion.div>
      </div>

      <div className="text-center">
        <p className="font-display text-sm tracking-wide text-mist/90">{meta.name}</p>
        <p className="text-xs text-mist/50">{STATE_LABEL[state]}</p>
      </div>
    </div>
  );
}
