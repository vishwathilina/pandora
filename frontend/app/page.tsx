"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { VideoBackdrop } from "@/components/VideoBackdrop";
import { SectionDivider } from "@/components/SectionDivider";
import { SoulAnimalAvatar } from "@/components/SoulAnimalAvatar";
import { SOUL_ANIMALS, NAVI_ROLES } from "@/lib/soul-animals";

const FEATURES = [
  {
    title: "Grounded in real records",
    body: "Every answer is pulled from the shared Pandora knowledge base — never invented lore.",
  },
  {
    title: "Evidence-preserving",
    body: "Conflicting field reports are shown side by side instead of quietly picking a winner.",
  },
  {
    title: "Cited, always",
    body: "Every claim links back to a document, page, and excerpt you can verify yourself.",
  },
  {
    title: "Hybrid retrieval",
    body: "Semantic and keyword search are fused so both exact terms and meaning are matched.",
  },
  {
    title: "Grows with you",
    body: "Upload your own field PDFs at any time to expand the shared knowledge base.",
  },
  {
    title: "Honest when unsure",
    body: "If the evidence isn't there, your companion says so instead of guessing.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Awaken a companion",
    body: "Register with a Navi ID, choose your gender, and bond with a soul animal.",
  },
  {
    step: "02",
    title: "Choose your role",
    body: "Researcher, Guardian, or Citizen — it shapes how answers are explained to you.",
  },
  {
    step: "03",
    title: "Ask anything",
    body: "Oceans, wildlife, emergencies, medicinal plants — your companion listens and thinks.",
  },
  {
    step: "04",
    title: "Get a grounded answer",
    body: "A cited, evidence-aware answer streams in, with sources you can open and check.",
  },
];

export default function Home() {
  const router = useRouter();
  const { token, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && token) {
      router.replace("/chat");
    }
  }, [isLoading, token, router]);

  if (isLoading || token) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center">
        <VideoBackdrop src="/videos/login-background.mp4" />
        <p className="font-display text-lg tracking-wide text-glow/80 animate-bio-pulse">
          Pandora is listening...
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <VideoBackdrop src="/videos/login-background.mp4" />

      <nav className="flex items-center justify-between px-6 py-6 sm:px-12">
        <p className="font-display text-sm tracking-[0.2em] text-mist bio-glow-text">
          PANDORA <span className="text-glow">GUARDIAN</span>
        </p>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-xs text-mist/70 hover:text-glow">
            Log in
          </Link>
          <Link href="/register" className="btn-secondary !py-2 !px-4 text-xs">
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center px-4 pb-24 pt-6 text-center sm:pt-12">
        <p className="text-xs uppercase tracking-[0.35em] text-glow/70">Pandora Knowledge Guardian</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl leading-tight text-mist bio-glow-text sm:text-6xl">
          Your Companion Awaits in Pandora
        </h1>
        <SectionDivider className="mt-6 mb-4" />
        <p className="max-w-xl text-sm text-mist/70 sm:text-base">
          Bond with a soul animal, then ask about Pandora&apos;s oceans, wildlife, and unfolding
          incidents. Every answer is grounded in the shared knowledge base, cited, and honest when
          the evidence runs out.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link href="/register" className="btn-primary">
            Awaken a Companion
          </Link>
          <Link href="/login" className="btn-secondary">
            Enter Pandora
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.2em] text-mist/40">
          <span>Grounded, not guessed</span>
          <span className="hidden sm:inline">•</span>
          <span>Sources on every answer</span>
          <span className="hidden sm:inline">•</span>
          <span>Two soul animals</span>
          <span className="hidden sm:inline">•</span>
          <span>Three companion roles</span>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-5xl px-4 pb-24">
        <p className="text-center text-xs uppercase tracking-[0.3em] text-glow/60">How it works</p>
        <h2 className="mt-2 text-center font-display text-2xl text-mist sm:text-3xl">
          From stranger to bonded companion in four steps
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-glow/10 bg-abyss/60 p-5 backdrop-blur-sm"
            >
              <p className="font-display text-2xl text-glow/50">{item.step}</p>
              <p className="mt-2 font-display text-sm text-mist">{item.title}</p>
              <p className="mt-2 text-xs leading-relaxed text-mist/60">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Soul animals */}
      <section className="mx-auto max-w-5xl px-4 pb-24">
        <p className="text-center text-xs uppercase tracking-[0.3em] text-glow/60">Choose your bond</p>
        <h2 className="mt-2 text-center font-display text-2xl text-mist sm:text-3xl">
          Two soul animals, one attentive companion
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {SOUL_ANIMALS.map((animal) => (
            <div
              key={animal.id}
              className="flex flex-col items-center gap-5 rounded-3xl border border-glow/10 bg-abyss/60 p-8 text-center backdrop-blur-sm sm:flex-row sm:text-left"
            >
              <SoulAnimalAvatar soulAnimal={animal.id} state="idle" size={120} />
              <div>
                <p className="font-display text-lg text-mist">{animal.name}</p>
                <p className="text-xs uppercase tracking-[0.15em]" style={{ color: animal.accent }}>
                  {animal.tagline}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-mist/60">{animal.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Roles */}
      <section className="mx-auto max-w-5xl px-4 pb-24">
        <p className="text-center text-xs uppercase tracking-[0.3em] text-glow/60">Choose your role</p>
        <h2 className="mt-2 text-center font-display text-2xl text-mist sm:text-3xl">
          Answers briefed the way you need them
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {NAVI_ROLES.map((role) => (
            <div
              key={role.id}
              className="rounded-2xl border border-glow/10 bg-abyss/60 p-6 text-left backdrop-blur-sm"
            >
              <p className="font-display text-base text-glow">{role.name}</p>
              <p className="mt-2 text-xs leading-relaxed text-mist/60">{role.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sample answer preview */}
      <section className="mx-auto max-w-3xl px-4 pb-24">
        <p className="text-center text-xs uppercase tracking-[0.3em] text-glow/60">See it in action</p>
        <h2 className="mt-2 text-center font-display text-2xl text-mist sm:text-3xl">
          Every claim, traced back to a source
        </h2>
        <div className="mt-8 rounded-3xl border border-glow/10 bg-abyss/70 p-6 text-left backdrop-blur-sm sm:p-8">
          <div className="flex justify-end">
            <p className="rounded-2xl bg-teal/60 px-4 py-2 text-sm text-mist">
              Why did the water turn turquoise at Awa Reef?
            </p>
          </div>
          <div className="mt-4 space-y-2 text-sm leading-relaxed text-mist/80">
            <p>
              The cause has not been confirmed — three records disagree. Field Note FN-A suggests a
              plankton bloom after calm, hot days <span className="text-glow">[S1]</span>. Field Note
              FN-B points to a damaged waste container from a pigment workshop upstream{" "}
              <span className="text-glow">[S2]</span>. Laboratory Note LAB-C detected elevated mineral
              particles, but its chain-of-custody record is incomplete{" "}
              <span className="text-glow">[S3]</span>.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {["S1 · p.47", "S2 · p.40", "S3 · p.7", "S4 · p.48"].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-glow/20 bg-glow/5 px-3 py-1 text-[11px] text-glow/80"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="mx-auto max-w-5xl px-4 pb-24">
        <p className="text-center text-xs uppercase tracking-[0.3em] text-glow/60">Why it&apos;s different</p>
        <h2 className="mt-2 text-center font-display text-2xl text-mist sm:text-3xl">
          Built to be trusted, not just impressive
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-glow/10 bg-abyss/50 p-5 text-left backdrop-blur-sm"
            >
              <p className="font-display text-sm text-glow">{feature.title}</p>
              <p className="mt-2 text-xs leading-relaxed text-mist/60">{feature.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-2xl px-4 pb-20 text-center">
        <div className="rounded-3xl border border-glow/15 bg-abyss/70 px-6 py-12 backdrop-blur-sm">
          <Image
            src="/images/akula.webp"
            alt=""
            width={56}
            height={56}
            className="mx-auto mb-4 opacity-80"
          />
          <h2 className="font-display text-2xl text-mist bio-glow-text sm:text-3xl">
            The current is waiting.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-mist/60">
            Bond with your soul animal and start asking the questions that matter — every answer
            grounded, every source visible.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link href="/register" className="btn-primary">
              Awaken a Companion
            </Link>
            <Link href="/login" className="btn-secondary">
              Enter Pandora
            </Link>
          </div>
        </div>
        <p className="mt-10 text-[11px] uppercase tracking-[0.25em] text-mist/30">
          Pandora Knowledge Guardian — Buildertoon 2026
        </p>
      </section>
    </div>
  );
}
