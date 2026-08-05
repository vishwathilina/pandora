import Link from "next/link";
import { AuroraBackdrop } from "@/components/AuroraBackdrop";
import { SectionDivider } from "@/components/SectionDivider";
import { RegisterWizard } from "@/components/RegisterWizard";

export default function RegisterPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-16">
      <AuroraBackdrop />

      <p className="mb-2 text-xs uppercase tracking-[0.3em] text-glow/70">Pandora Knowledge Guardian</p>
      <h1 className="font-display text-4xl text-mist bio-glow-text sm:text-5xl">Awaken your companion</h1>
      <SectionDivider className="mt-4 mb-6" />

      <RegisterWizard />

      <p className="mt-6 text-sm text-mist/50">
        Already bonded with a companion?{" "}
        <Link href="/login" className="text-glow hover:underline">
          Return to Pandora
        </Link>
      </p>
    </div>
  );
}
