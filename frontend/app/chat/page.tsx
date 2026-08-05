"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useChat } from "@/lib/use-chat";
import { uploadDocument, ApiError } from "@/lib/api";
import { ChatRockPath } from "@/components/chat/ChatRockPath";
import { ChatHeader } from "@/components/chat/ChatHeader";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { SoulAnimalAvatar } from "@/components/SoulAnimalAvatar";
import { AuroraBackdrop } from "@/components/AuroraBackdrop";

export default function ChatPage() {
  const router = useRouter();
  const { token, navi, isLoading: isAuthLoading } = useAuth();
  const {
    sessions,
    activeSessionId,
    setActiveSessionId,
    messages,
    avatarState,
    isLoadingSessions,
    startNewSession,
    removeSession,
    sendMessage,
    error,
  } = useChat(token);

  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isAuthLoading && !token) {
      router.replace("/login");
    }
  }, [isAuthLoading, token, router]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  if (isAuthLoading || !navi) {
    return (
      <div className="relative flex min-h-screen items-center justify-center">
        <AuroraBackdrop />
        <p className="font-display text-glow/70">Pandora is listening...</p>
      </div>
    );
  }

  async function handleSend(content: string) {
    setIsSending(true);
    try {
      await sendMessage(content);
    } finally {
      setIsSending(false);
    }
  }

  async function handleUpload(file: File) {
    if (!token) return;
    setUploadStatus(`Ingesting ${file.name}...`);
    try {
      const document = await uploadDocument(token, file);
      setUploadStatus(
        document.status === "ready"
          ? `${file.name} added to the knowledge base (${document.chunk_count} chunks).`
          : `${file.name} could not be processed: ${document.error_message ?? "unknown error"}`,
      );
    } catch (err) {
      setUploadStatus(err instanceof ApiError ? `Upload failed: ${err.message}` : "Upload failed.");
    } finally {
      setTimeout(() => setUploadStatus(null), 6000);
    }
  }

  return (
    <div className="relative flex h-screen flex-col overflow-hidden">
      <AuroraBackdrop />
      <ChatHeader onReset={() => startNewSession()} />

      <div className="flex flex-1 overflow-hidden">
        <div className="w-64 flex-none">
          <ChatRockPath
            sessions={sessions}
            activeSessionId={activeSessionId}
            onSelect={setActiveSessionId}
            onDelete={removeSession}
            onNewSession={() => startNewSession()}
            isLoading={isLoadingSessions}
          />
        </div>

        <main className="flex flex-1 flex-col">
          <div className="flex items-center justify-center border-b border-glow/10 bg-abyss/30 py-4">
            <SoulAnimalAvatar soulAnimal={navi.soul_animal} state={avatarState} size={120} />
          </div>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
            {messages.length === 0 && (
              <div className="mx-auto max-w-md pt-10 text-center text-sm text-mist/40">
                Ask about environmental threats, marine species, emergency response, or community
                knowledge. Your companion answers only from Pandora&apos;s knowledge base and will say
                so when evidence is missing.
              </div>
            )}
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            {error && <p className="text-center text-xs text-bio-pink">{error}</p>}
          </div>

          <ChatComposer
            onSend={handleSend}
            onUpload={handleUpload}
            disabled={isSending}
            uploadStatus={uploadStatus}
          />
        </main>
      </div>
    </div>
  );
}
