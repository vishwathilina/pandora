"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";

export function ChatComposer({
  onSend,
  onUpload,
  disabled,
  uploadStatus,
}: {
  onSend: (content: string) => void;
  onUpload: (file: File) => void;
  disabled: boolean;
  uploadStatus: string | null;
}) {
  const [value, setValue] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function submit() {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit();
  }

  return (
    <div className="border-t border-glow/10 bg-abyss/60 px-4 py-4">
      {uploadStatus && <p className="mb-2 text-xs text-glow/70">{uploadStatus}</p>}
      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onUpload(file);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="btn-secondary !px-3"
          title="Upload a PDF into the knowledge base"
          aria-label="Upload document"
        >
          +PDF
        </button>

        <textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Ask about Pandora's oceans, wildlife, or an unfolding incident..."
          rows={1}
          className="input max-h-32 flex-1 resize-none"
        />

        <button type="submit" disabled={disabled || !value.trim()} className="btn-primary disabled:opacity-50">
          Send
        </button>
      </form>
    </div>
  );
}
