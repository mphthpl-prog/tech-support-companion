import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import type { ChatStatus, UIMessage } from "ai";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, Check } from "lucide-react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
  ConversationDownload,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
  MessageAction,
  MessageActions,
} from "@/components/ai-elements/message";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { streamChat } from "@/lib/chat-client";
import { takePendingMessage } from "@/lib/pending-message";
import { threadMessagesQueryOptions } from "@/lib/threads";
import { Composer } from "./composer";
import { Welcome } from "./welcome";

export function ChatWindow({
  threadId,
  initialMessages,
}: {
  threadId: string;
  initialMessages: Array<UIMessage>;
}): ReactElement {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const queryClient = useQueryClient();
  const handleSend = useCallback(
    async (text: string): Promise<void> => {
      if (controllerRef.current !== null) {
        return;
      }
      const controller = new AbortController();
      controllerRef.current = controller;
      const userMessage: UIMessage = {
        id: crypto.randomUUID(),
        role: "user",
        parts: [{ type: "text", text }],
      };
      const assistantId = crypto.randomUUID();
      let succeeded = false;
      setMessages((previous) => [...previous, userMessage]);
      setDraft("");
      setError(null);
      setStatus("submitted");
      inputRef.current?.focus();
      try {
        await streamChat({
          threadId,
          text,
          signal: controller.signal,
          onText: (content) => {
            setStatus("streaming");
            setMessages((previous) => {
              const assistant: UIMessage = {
                id: assistantId,
                role: "assistant",
                parts: [{ type: "text", text: content }],
              };
              return previous.some((item) => item.id === assistantId)
                ? previous.map((item) => (item.id === assistantId ? assistant : item))
                : [...previous, assistant];
            });
          },
        });
        succeeded = true;
        setStatus("ready");
      } catch (error_) {
        if (controller.signal.aborted) {
          setStatus("ready");
        } else {
          setError(
            error_ instanceof Error ? error_.message : "Couldn't get an answer. Please try again.",
          );
          setStatus("error");
        }
      } finally {
        controllerRef.current = null;
        await queryClient.invalidateQueries({ queryKey: ["threads"] });
        try {
          const saved = await queryClient.fetchQuery(threadMessagesQueryOptions(threadId));
          if (succeeded || controller.signal.aborted) {
            setMessages(saved);
          }
        } catch {
          setError("Couldn't refresh the saved conversation. Please reload to check it.");
        }
        inputRef.current?.focus();
      }
    },
    [threadId, queryClient],
  );
  useEffect(() => {
    inputRef.current?.focus();
    const pending = takePendingMessage(threadId);
    if (pending !== null) {
      void handleSend(pending);
    }
  }, [threadId, handleSend]);
  async function copy(message: UIMessage): Promise<void> {
    try {
      await navigator.clipboard.writeText(
        message.parts
          .filter((part) => part.type === "text")
          .map((part) => part.text)
          .join(""),
      );
      setCopied(message.id);
    } catch {
      setError("Couldn't copy the answer. Please select the text to copy it.");
    }
  }
  const busy = status === "submitted" || status === "streaming";
  return (
    <div className="chat-page">
      {messages.length === 0 ? (
        <div className="welcome-scroll">
          <Welcome
            onChoose={(text) => {
              setDraft(text);
              inputRef.current?.focus();
            }}
          />
        </div>
      ) : (
        <Conversation className="min-h-0">
          <ConversationContent className="transcript">
            {messages.map((message) => (
              <Message key={message.id} from={message.role} className="max-w-full">
                {message.role === "assistant" && (
                  <div className="mb-1 flex items-center gap-2 text-xs font-semibold">
                    <img alt="" src="/patchline-mark.svg" className="size-6" />
                    Patchline
                  </div>
                )}
                <MessageContent
                  className={message.role === "user" ? "user-message" : "w-full text-sm leading-7"}
                >
                  {message.parts.map((part, index) =>
                    part.type === "text" ? (
                      <MessageResponse
                        key={`${message.id}-${index}`}
                        isAnimating={busy && message.role === "assistant"}
                      >
                        {part.text}
                      </MessageResponse>
                    ) : null,
                  )}
                </MessageContent>
                {message.role === "assistant" && !busy && (
                  <MessageActions>
                    <MessageAction
                      tooltip={copied === message.id ? "Copied" : "Copy answer"}
                      onClick={() => {
                        void copy(message);
                      }}
                    >
                      {copied === message.id ? (
                        <Check className="size-3.5" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </MessageAction>
                  </MessageActions>
                )}
              </Message>
            ))}
            {status === "submitted" && (
              <div role="status" className="flex items-center gap-3">
                <img alt="" src="/patchline-mark.svg" className="size-6" />
                <Shimmer>Thinking…</Shimmer>
              </div>
            )}
          </ConversationContent>
          <ConversationScrollButton />
          <ConversationDownload
            messages={messages}
            filename="patchline-conversation.md"
            title="Download conversation"
            aria-label="Download conversation"
          />
        </Conversation>
      )}
      <div className="composer-area">
        {error !== null && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <Composer
          value={draft}
          onChange={setDraft}
          onSend={handleSend}
          status={status}
          onStop={() => {
            controllerRef.current?.abort();
          }}
          inputRef={inputRef}
        />
      </div>
    </div>
  );
}
