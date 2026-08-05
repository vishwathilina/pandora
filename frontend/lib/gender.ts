import type { Gender } from "@/lib/types";

export const GENDER_OPTIONS: { id: Gender; label: string; portrait: string | null }[] = [
  { id: "female", label: "Female", portrait: "/images/female navi.webp" },
  { id: "male", label: "Male", portrait: "/images/male navi1.webp" },
  { id: "other", label: "Other", portrait: null },
  { id: "unspecified", label: "Prefer not to say", portrait: null },
];

export function getGenderPortrait(gender: Gender): string | null {
  return GENDER_OPTIONS.find((option) => option.id === gender)?.portrait ?? null;
}
