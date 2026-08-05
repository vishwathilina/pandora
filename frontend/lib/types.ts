export type SoulAnimal = "tulkun" | "skimwing";
export type NaviRole = "researcher" | "guardian" | "citizen";
export type Gender = "female" | "male" | "other" | "unspecified";

export interface NaviProfile {
  id: string;
  navi_id: string;
  navi_name: string;
  gender: Gender;
  soul_animal: SoulAnimal;
  role: NaviRole;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  navi: NaviProfile;
}

export interface ChatSession {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface Citation {
  tag: string;
  document: string;
  page: number | null;
  section: string | null;
  excerpt: string;
  evidence_labels: string[];
  relevance_score: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  citations: Citation[];
  insufficient_evidence: boolean;
  created_at: string;
}

export type DocumentStatus = "processing" | "ready" | "failed";

export interface KnowledgeDocument {
  id: string;
  filename: string;
  source: "preloaded" | "upload";
  status: DocumentStatus;
  chunk_count: number;
  error_message: string | null;
  created_at: string;
}
