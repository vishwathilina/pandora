import type { NaviRole, SoulAnimal } from "@/lib/types";

export interface SoulAnimalMeta {
  id: SoulAnimal;
  name: string;
  tagline: string;
  description: string;
  image: string | null;
  accent: string;
  accentSoft: string;
}

export const SOUL_ANIMALS: SoulAnimalMeta[] = [
  {
    id: "tulkun",
    name: "Tulkun",
    tagline: "Voice of the deep current",
    description:
      "A vast, singing kin of the open ocean. Tulkun companions bring patient wisdom and long memory to every question.",
    image: "/images/tulkun.webp",
    accent: "#35e6c4",
    accentSoft: "rgba(53, 230, 196, 0.18)",
  },
  {
    id: "skimwing",
    name: "Skimwing",
    tagline: "Wing that skims the tide",
    description:
      "A swift glider that skims reef and surf alike. Skimwing companions are quick, alert, and always scanning the horizon.",
    image: "/images/akula.webp",
    accent: "#9b7cf0",
    accentSoft: "rgba(155, 124, 240, 0.18)",
  },
]; 

export function getSoulAnimal(id: SoulAnimal): SoulAnimalMeta {
  return SOUL_ANIMALS.find((animal) => animal.id === id) ?? SOUL_ANIMALS[0];
}

export interface NaviRoleMeta {
  id: NaviRole;
  name: string;
  description: string;
}

export const NAVI_ROLES: NaviRoleMeta[] = [
  {
    id: "guardian",
    name: "Guardian",
    description: "Field responder. Answers lead with clear, prioritized, action-first steps.",
  },
  {
    id: "researcher",
    name: "Researcher",
    description: "Technical detail. Answers include precise data and confidence levels.",
  },
  {
    id: "citizen",
    name: "Citizen",
    description: "Plain language. Answers avoid jargon and explain any technical terms.",
  },
];
