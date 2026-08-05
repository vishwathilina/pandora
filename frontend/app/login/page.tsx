import Link from "next/link";
import { VideoBackdrop } from "@/components/VideoBackdrop";
import { SectionDivider } from "@/components/SectionDivider";
import { LoginForm } from "@/components/LoginForm";
import { AuroraBackdrop } from "@/components/AuroraBackdrop";

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-16">
       <AuroraBackdrop/>

      <p className="mb-2 text-xs uppercase tracking-[0.3em] text-glow/70">Pandora Knowledge Guardian</p>
      <h1 className="font-display text-4xl text-mist bio-glow-text sm:text-5xl">Return to Pandora</h1>
      <SectionDivider className="mt-4 mb-6" />

      <LoginForm />

      <p className="mt-6 text-sm text-mist/50">
        New to the network?{" "}
        <Link href="/register" className="text-glow hover:underline">
          Awaken a companion
        </Link>
      </p>
    </div>
  );
}
