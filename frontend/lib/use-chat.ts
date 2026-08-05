"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createSession,
  deleteSession as deleteSessionRequest,
  getMessages,
  listSessions,
  streamChatMessage,
} from "@/lib/api";
import type { ChatMessage, ChatSession } from "@/lib/types";
import type { AvatarState } from "@/components/SoulAnimalAvatar";

export function useChat(token: string | null) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [avatarState, setAvatarState] = useState<AvatarState>("idle");
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const skipNextMessagesFetchRef = useRef(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    Promise.resolve()
      .then(() => setIsLoadingSessions(true))
      .then(() => listSessions(token))
      .then((result) => {
        if (!active) return;
        setSessions(result);
        if (result.length > 0) {
          setActiveSessionId(result[0].id);
        }
      })
      .finally(() => {
        if (active) setIsLoadingSessions(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (skipNextMessagesFetchRef.current) {
      skipNextMessagesFetchRef.current = false;
      return;
    }
    if (!token || !activeSessionId) {
      Promise.resolve().then(() => setMessages([]));
      return;
    }
    Promise.resolve().then(() => setIsLoadingMessages(true));
    getMessages(token, activeSessionId)
      .then(setMessages)
      .catch(() => setMessages([]))
      .finally(() => setIsLoadingMessages(false));
  }, [token, activeSessionId]);

  const startNewSession = useCallback(async () => {
    if (!token) return;
    const session = await createSession(token);
    skipNextMessagesFetchRef.current = true;
    setSessions((current) =>
      current.some((existing) => existing.id === session.id) ? current : [session, ...current],
    );
    setActiveSessionId(session.id);
    setMessages([]);
    return session;
  }, [token]);

  const removeSession = useCallback(
    async (sessionId: string) => {
      if (!token) return;
      await deleteSessionRequest(token, sessionId);
      setSessions((current) => current.filter((session) => session.id !== sessionId));
      if (activeSessionId === sessionId) {
        setActiveSessionId(null);
        setMessages([]);
      }
    },
    [token, activeSessionId],
  );

  const sendMessage = useCallback(
    async (content: string) => {
      if (!token) return;
      setError(null);

      let sessionId = activeSessionId;
      if (!sessionId) {
        const session = await startNewSession();
        if (!session) return;
        sessionId = session.id;
      }

      const userMessage: ChatMessage = {
        id: `pending-user-${Date.now()}`,
        role: "user",
        content,
        citations: [],
        insufficient_evidence: false,
        created_at: new Date().toISOString(),
      };
      const pendingAssistantId = `pending-assistant-${Date.now()}`;
      const assistantMessage: ChatMessage = {
        id: pendingAssistantId,
        role: "assistant",
        content: "",
        citations: [],
        insufficient_evidence: false,
        created_at: new Date().toISOString(),
      };

      setMessages((current) => [...current, userMessage, assistantMessage]);
      setAvatarState("thinking");

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        let receivedFirstToken = false;
        await streamChatMessage(
          token,
          sessionId,
          content,
          (event) => {
            if (event.type === "token" && event.content) {
              if (!receivedFirstToken) {
                receivedFirstToken = true;
                setAvatarState("speaking");
              }
              setMessages((current) =>
                current.map((message) =>
                  message.id === pendingAssistantId
                    ? { ...message, content: message.content + event.content }
                    : message,
                ),
              );
            } else if (event.type === "done") {
              setMessages((current) =>
                current.map((message) =>
                  message.id === pendingAssistantId
                    ? {
                        ...message,
                        id: event.message_id ?? message.id,
                        citations: event.citations ?? [],
                        insufficient_evidence: Boolean(event.insufficient_evidence),
                      }
                    : message,
                ),
              );
              if (event.session_title) {
                setSessions((current) =>
                  current.map((session) =>
                    session.id === sessionId ? { ...session, title: event.session_title! } : session,
                  ),
                );
              }
            }
          },
          controller.signal,
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "The current went quiet. Try again.");
      } finally {
        setAvatarState("idle");
      }
    },
    [token, activeSessionId, startNewSession],
  );

  return {
    sessions,
    activeSessionId,
    setActiveSessionId,
    messages,
    avatarState,
    isLoadingSessions,
    isLoadingMessages,
    error,
    startNewSession,
    removeSession,
    sendMessage,
  };
}
