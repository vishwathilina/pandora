"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiError, login } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export function LoginForm() {
  const router = useRouter();
  const { login: setAuthSession } = useAuth();
  const [naviId, setNaviId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await login({ navi_id: naviId.trim(), password });
      setAuthSession(result.access_token, result.navi);
      router.push("/chat");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.status === 429
            ? "Too many attempts. Rest a moment before trying again."
            : err.message
          : "Could not reach the Pandora network. Try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-sm space-y-5 rounded-3xl border border-glow/15 bg-deep/60 p-8 shadow-[0_0_60px_rgba(53,230,196,0.08)] backdrop-blur"
    >
      <div>
        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-mist/40">
          Navi ID
        </label>
        <input
          value={naviId}
          onChange={(event) => setNaviId(event.target.value)}
          className="input"
          autoComplete="username"
          required
        />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-mist/40">
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="input"
          autoComplete="current-password"
          required
        />
      </div>

      {error && <p className="text-sm text-bio-pink">{error}</p>}

      <button type="submit" disabled={isSubmitting} className="btn-primary w-full disabled:opacity-60">
        {isSubmitting ? "Reaching through the current..." : "Enter Pandora"}
      </button>
    </form>
  );
}
