import type {
  AuthResponse,
  ChatMessage,
  ChatSession,
  Gender,
  KnowledgeDocument,
  NaviProfile,
  NaviRole,
  SoulAnimal,
} from "@/lib/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, headers, ...rest } = options;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      ...(rest.body && !(rest.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const data = await response.json();
      detail = data.detail || detail;
    } catch {
      // ignore body parse errors
    }
    throw new ApiError(detail, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

export function register(payload: {
  navi_id: string;
  password: string;
  navi_name: string;
  gender: Gender;
  soul_animal: SoulAnimal;
  role: NaviRole;
}) {
  return request<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function login(payload: { navi_id: string; password: string }) {
  return request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchMe(token: string) {
  return request<NaviProfile>("/auth/me", { token });
}

export function listSessions(token: string) {
  return request<ChatSession[]>("/sessions", { token });
}

export function createSession(token: string, title?: string) {
  return request<ChatSession>("/sessions", {
    method: "POST",
    token,
    body: JSON.stringify({ title }),
  });
}

export function deleteSession(token: string, sessionId: string) {
  return request<void>(`/sessions/${sessionId}`, { method: "DELETE", token });
}

export function getMessages(token: string, sessionId: string) {
  return request<ChatMessage[]>(`/sessions/${sessionId}/messages`, { token });
}

export function listDocuments(token: string) {
  return request<KnowledgeDocument[]>("/documents", { token });
}

export function uploadDocument(token: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return request<KnowledgeDocument>("/documents/upload", {
    method: "POST",
    token,
    body: formData,
  });
}

export interface StreamEvent {
  type: "token" | "done";
  content?: string;
  citations?: ChatMessage["citations"];
  insufficient_evidence?: boolean;
  session_title?: string;
  message_id?: string;
  generation_failed?: boolean;
}

export async function streamChatMessage(
  token: string,
  sessionId: string,
  content: string,
  onEvent: (event: StreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/chat/${sessionId}/message`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ content }),
    signal,
  });

  if (!response.ok || !response.body) {
    let detail = response.statusText;
    try {
      const data = await response.json();
      detail = data.detail || detail;
    } catch {
      // ignore
    }
    throw new ApiError(detail, response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";

    for (const rawEvent of events) {
      const line = rawEvent.trim();
      if (!line.startsWith("data:")) continue;
      const jsonPart = line.slice(5).trim();
      if (!jsonPart) continue;
      try {
        onEvent(JSON.parse(jsonPart) as StreamEvent);
      } catch {
        // ignore malformed chunk
      }
    }
  }
}
