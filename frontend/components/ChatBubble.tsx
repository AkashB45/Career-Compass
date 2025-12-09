"use client";

interface ChatBubbleProps {
  sender: "user" | "bot";
  text: string;
}

export default function ChatBubble({ sender, text }: ChatBubbleProps) {
  const isUser = sender === "user";

  return (
    <div
      className={`max-w-[80%] my-2 p-3 rounded-xl text-sm ${
        isUser
          ? "bg-blue-600 text-white self-end ml-auto"
          : "bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white self-start"
      }`}
    >
      {text}
    </div>
  );
}
