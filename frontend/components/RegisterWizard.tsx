"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ApiError, register } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { GENDER_OPTIONS, getGenderPortrait } from "@/lib/gender";
import { NAVI_ROLES, SOUL_ANIMALS } from "@/lib/soul-animals";
import { SoulAnimalAvatar } from "@/components/SoulAnimalAvatar";
import { StepDots } from "@/components/ui/StepDots";
import type { Gender, NaviRole, SoulAnimal } from "@/lib/types";

const STEPS = ["identity", "soul-animal", "role"] as const;

export function RegisterWizard() {
  const router = useRouter();
  const { login: setAuthSession } = useAuth();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [naviId, setNaviId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [naviName, setNaviName] = useState("");
  const [gender, setGender] = useState<Gender>("unspecified");
  const [soulAnimal, setSoulAnimal] = useState<SoulAnimal>("tulkun");
  const [role, setRole] = useState<NaviRole>("citizen");

  const portrait = useMemo(() => getGenderPortrait(gender), [gender]);

  function validateIdentity(): string | null {
    if (naviId.trim().length < 3) return "Navi ID must be at least 3 characters.";
    if (!/^[a-zA-Z0-9_-]+$/.test(naviId.trim())) {
      return "Navi ID can only contain letters, numbers, underscores, and hyphens.";
    }
    if (password.length < 6) return "Password must be at least 6 characters.";
    if (password !== confirmPassword) return "Passwords do not match.";
    if (naviName.trim().length < 1) return "Please enter a Navi name.";
    return null;
  }

  function goNext() {
    if (step === 0) {
      const validationError = validateIdentity();
      if (validationError) {
        setError(validationError);
        return;
      }
    }
    setError(null);
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }

  function goBack() {
    setError(null);
    setStep((current) => Math.max(current - 1, 0));
  }

  async function handleSubmit() {
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await register({
        navi_id: naviId.trim(),
        password,
        navi_name: naviName.trim(),
        gender,
        soul_animal: soulAnimal,
        role,
      });
      setAuthSession(result.access_token, result.navi);
      router.push("/chat");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-xl">
      <StepDots total={STEPS.length} current={step} />

      <div className="mt-8 rounded-3xl border border-glow/15 bg-deep/60 p-8 shadow-[0_0_60px_rgba(53,230,196,0.08)] backdrop-blur">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="identity"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display text-2xl text-mist bio-glow-text">Create your Navi</h2>
                <p className="mt-1 text-sm text-mist/60">Your identity within the Pandora network.</p>
              </div>

              <div className="flex gap-6">
                <div className="flex-1 space-y-4">
                  <Field label="Navi ID">
                    <input
                      value={naviId}
                      onChange={(event) => setNaviId(event.target.value)}
                      placeholder="e.g. river-warden-7"
                      className="input"
                      autoComplete="username"
                    />
                  </Field>
                  <Field label="Navi name">
                    <input
                      value={naviName}
                      onChange={(event) => setNaviName(event.target.value)}
                      placeholder="How the network will address you"
                      className="input"
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Password">
                      <input
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className="input"
                        autoComplete="new-password"
                      />
                    </Field>
                    <Field label="Confirm password">
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        className="input"
                        autoComplete="new-password"
                      />
                    </Field>
                  </div>
                  <Field label="Gender">
                    <div className="flex flex-wrap gap-2">
                      {GENDER_OPTIONS.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setGender(option.id)}
                          className={`rounded-full border px-3 py-1.5 text-sm transition ${
                            gender === option.id
                              ? "border-glow bg-glow/15 text-glow"
                              : "border-mist/15 text-mist/60 hover:border-mist/30"
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </Field>
                </div>

                <div className="hidden w-32 flex-none items-center justify-center sm:flex">
                  {portrait ? (
                    <div className="relative h-40 w-32 overflow-hidden rounded-2xl border border-glow/20 bg-teal/30">
                      <Image src={portrait} alt="" fill sizes="128px" className="object-cover object-top" />
                    </div>
                  ) : (
                    <div className="flex h-40 w-32 items-center justify-center rounded-2xl border border-dashed border-mist/15 text-center text-xs text-mist/40">
                      Your Navi portrait
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="soul-animal"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display text-2xl text-mist bio-glow-text">Choose your soul animal</h2>
                <p className="mt-1 text-sm text-mist/60">Your companion through every question you ask.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {SOUL_ANIMALS.map((animal) => (
                  <button
                    key={animal.id}
                    type="button"
                    onClick={() => setSoulAnimal(animal.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      soulAnimal === animal.id
                        ? "border-glow bg-glow/10"
                        : "border-mist/10 hover:border-mist/25"
                    }`}
                  >
                    <div className="flex justify-center py-2">
                      <SoulAnimalAvatar soulAnimal={animal.id} size={96} />
                    </div>
                    <p className="mt-2 text-center text-xs text-mist/60">{animal.tagline}</p>
                  </button>
                ))}
              </div>
              <p className="text-center text-xs text-mist/40">
                {SOUL_ANIMALS.find((animal) => animal.id === soulAnimal)?.description}
              </p>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="role"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              <div>
                <h2 className="font-display text-2xl text-mist bio-glow-text">Your role in the network</h2>
                <p className="mt-1 text-sm text-mist/60">
                  Shapes how your companion explains what it finds.
                </p>
              </div>

              <div className="space-y-3">
                {NAVI_ROLES.map((roleOption) => (
                  <button
                    key={roleOption.id}
                    type="button"
                    onClick={() => setRole(roleOption.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      role === roleOption.id
                        ? "border-glow bg-glow/10"
                        : "border-mist/10 hover:border-mist/25"
                    }`}
                  >
                    <p className="font-display text-sm text-mist">{roleOption.name}</p>
                    <p className="mt-1 text-xs text-mist/50">{roleOption.description}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && <p className="mt-4 text-sm text-bio-pink">{error}</p>}

        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 0}
            className="text-sm text-mist/50 transition hover:text-mist disabled:opacity-0"
          >
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button type="button" onClick={goNext} className="btn-primary">
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="btn-primary disabled:opacity-60"
            >
              {isSubmitting ? "Awakening your companion..." : "Enter Pandora"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-mist/40">
        {label}
      </span>
      {children}
    </label>
  );
}
