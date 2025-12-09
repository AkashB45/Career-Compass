"use client";

import { useState } from "react";

interface ChatInputProps {
  onSend: (text: string) => void;
}

export default function ChatInput({ onSend }: ChatInputProps) {
  const [value, setValue] = useState("");

  const send = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex gap-2 mt-4">
      <input
        className="flex-1 p-3 border rounded bg-white dark:bg-gray-800 dark:border-gray-700 text-sm"
        placeholder="Ask about skills, roles, learning roadmaps..."
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <button
        onClick={send}
        className="px-5 py-2 bg-blue-600 text-white rounded text-sm"
      >
        Send
      </button>
    </div>
  );
}
