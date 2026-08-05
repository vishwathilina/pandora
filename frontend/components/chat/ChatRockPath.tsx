"use client";

import { RockNode } from "@/components/chat/RockNode";
import type { ChatSession } from "@/lib/types";

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function ChatRockPath({
  sessions,
  activeSessionId,
  onSelect,
  onDelete,
  onNewSession,
  isLoading,
}: {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNewSession: () => void;
  isLoading: boolean;
}) {
  return (
    <aside className="flex h-full w-full flex-col border-r border-glow/10 bg-abyss/40">
      <div className="flex items-center justify-between px-4 py-4">
        <p className="font-display text-xs uppercase tracking-[0.25em] text-mist/40">Expeditions</p>
        <button type="button" onClick={onNewSession} className="btn-secondary !px-3 !py-1 text-xs">
          + New
        </button>
      </div>

      <div className="relative flex-1 overflow-y-auto px-3 pb-8">
        <div className="pointer-events-none absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-glow/25 via-mist/10 to-transparent" />

        {isLoading ? (
          <p className="mt-6 text-center text-xs text-mist/40">Charting the currents...</p>
        ) : sessions.length === 0 ? (
          <p className="mt-6 px-4 text-center text-xs text-mist/40">
            No expeditions yet. Ask your first question to begin one.
          </p>
        ) : (
          <div className="flex flex-col gap-4 py-4">
            {sessions.map((session, index) => (
              <RockNode
                key={session.id}
                title={session.title}
                timestamp={formatTimestamp(session.updated_at)}
                active={session.id === activeSessionId}
                align={index % 2 === 0 ? "left" : "right"}
                index={index}
                onSelect={() => onSelect(session.id)}
                onDelete={() => onDelete(session.id)}
              />
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
