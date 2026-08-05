"use client";

import { motion } from "framer-motion";
import { CitationsList } from "@/components/chat/CitationsList";
import type { ChatMessage } from "@/lib/types";

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-glow/15 text-mist border border-glow/20"
            : message.insufficient_evidence
              ? "border border-amber/30 bg-amber/5 text-mist/90"
              : "border border-mist/10 bg-deep/60 text-mist/90"
        }`}
      >
        {message.insufficient_evidence && (
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-amber">
            <span aria-hidden>⚠</span> Insufficient evidence in the knowledge base
          </p>
        )}
        {message.content ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <span className="inline-flex gap-1">
            <Dot />
            <Dot delay={0.15} />
            <Dot delay={0.3} />
          </span>
        )}
        {!isUser && <CitationsList citations={message.citations} />}
      </div>
    </motion.div>
  );
}

function Dot({ delay = 0 }: { delay?: number }) {
  return (
    <motion.span
      className="h-1.5 w-1.5 rounded-full bg-mist/40"
      animate={{ opacity: [0.3, 1, 0.3] }}
      transition={{ duration: 1, repeat: Infinity, delay }}
    />
  );
}
