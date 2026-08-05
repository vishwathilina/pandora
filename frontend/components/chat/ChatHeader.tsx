"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { getGenderPortrait } from "@/lib/gender";
import { getSoulAnimal } from "@/lib/soul-animals";

export function ChatHeader({ onReset }: { onReset: () => void }) {
  const router = useRouter();
  const { navi, logout } = useAuth();
  if (!navi) return null;

  const portrait = getGenderPortrait(navi.gender);
  const soulAnimal = getSoulAnimal(navi.soul_animal);

  return (
    <header className="flex items-center justify-between border-b border-glow/10 bg-abyss/60 px-6 py-3">
      <div className="flex items-center gap-3">
        {portrait ? (
          <div className="relative h-9 w-9 overflow-hidden rounded-full border border-glow/30">
            <Image src={portrait} alt="" fill sizes="36px" className="object-cover object-top" />
          </div>
        ) : (
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-glow/30 bg-teal/40 font-display text-xs text-glow">
            {navi.navi_name.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div>
          <p className="font-display text-sm text-mist">{navi.navi_name}</p>
          <p className="text-[10px] uppercase tracking-wide text-mist/40">
            {navi.role} · bonded with {soulAnimal.name}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button type="button" onClick={onReset} className="btn-secondary text-xs">
          Clear / Reset
        </button>
        <button
          type="button"
          onClick={() => {
            logout();
            router.push("/login");
          }}
          className="btn-secondary text-xs"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
