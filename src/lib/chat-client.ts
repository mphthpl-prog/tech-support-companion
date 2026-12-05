import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";
import { splitStreamText } from "./chat-shared";

export interface StreamChatOptions {
  threadId: string;
  text: string;
  signal: AbortSignal;
  onText: (text: string) => void;
}

export async function streamChat(options: StreamChatOptions): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token === undefined) {
    throw new Error("Please sign in again.");
  }
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ threadId: options.threadId, text: options.text }),
    signal: options.signal,
  });
  if (!response.ok || response.body === null) {
    const payload: unknown = await response.json().catch(() => null);
    const parsed = z.object({ error: z.string() }).safeParse(payload);
    const message = parsed.success
      ? parsed.data.error
      : "The assistant couldn't answer just now. Please try again.";
    throw new Error(message);
  }
  let raw = "";
  const sink = new WritableStream<string>({
    write(value): void {
      raw += value;
      const piece = splitStreamText(raw);
      options.onText(piece.text);
      if (piece.error !== null) {
        throw new Error(piece.error);
      }
    },
  });
  await response.body.pipeThrough(new TextDecoderStream()).pipeTo(sink);
}
