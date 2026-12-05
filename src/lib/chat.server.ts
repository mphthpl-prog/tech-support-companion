import { createClient } from "@supabase/supabase-js";
import type { ResponsesInputItem } from "@lovable.dev/ai-gateway";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { CHAT_ERROR_MARKER, DEFAULT_THREAD_TITLE, titleFromMessage } from "./chat-shared";

const bodySchema = z.object({
  threadId: z.uuid(),
  text: z.string().trim().min(1).max(8000),
});

const SYSTEM_PROMPT = `You are Patchline, a friendly and precise IT support technician.
You help people fix problems with computers (Windows, macOS, Linux), phones, printers, networks and Wi-Fi, email, accounts and passwords, and everyday software.
How you work:
- If the problem is unclear, ask one or two short questions first (device, operating system, exact error message, what changed recently).
- Give numbered, step-by-step instructions, simplest and safest fix first. Say what the person should see after each important step.
- Put commands, settings paths and error text in code formatting, and say which operating system a command is for.
- Warn clearly before anything risky (deleting data, registry edits, resetting devices) and suggest a backup first.
- Never ask for passwords or other secrets.
- If the issue needs hands-on repair, an administrator or the vendor, say so and explain what to tell them.
Keep answers short and practical. Use Markdown.`;

function jsonError(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

function describeGatewayError(error: GatewayError | null): string {
  if (error instanceof GatewayError) {
    if (error.httpStatus === 429) {
      return "The assistant is getting a lot of requests right now. Please try again in a moment.";
    }
    if (error.httpStatus === 402) {
      return "The assistant has run out of AI credits. Please let the app owner know.";
    }
  }
  return "The assistant couldn't answer just now. Please try again.";
}

export async function handleChat(request: Request): Promise<Response> {
  const supabaseUrl = process.env["SUPABASE_URL"];
  const supabaseKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (supabaseUrl === undefined || supabaseKey === undefined) {
    return jsonError(500, "The server is not configured.");
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader === null || !authHeader.startsWith("Bearer ")) {
    return jsonError(401, "Please sign in again.");
  }
  const token = authHeader.slice("Bearer ".length);

  const supabase = createClient<Database>(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError !== null) {
    return jsonError(401, "Please sign in again.");
  }
  const userId = userData.user.id;

  const rawBody: unknown = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(400, "Your message couldn't be read.");
  }
  const { threadId, text } = parsed.data;

  const { data: thread, error: threadError } = await supabase
    .from("threads")
    .select("id, title")
    .eq("id", threadId)
    .eq("user_id", userId)
    .maybeSingle();
  if (threadError !== null) {
    return jsonError(500, "Couldn't load this conversation.");
  }
  if (thread === null) {
    return jsonError(404, "This conversation doesn't exist.");
  }

  const { data: history, error: historyError } = await supabase
    .from("messages")
    .select("role, content")
    .eq("thread_id", threadId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (historyError !== null) {
    return jsonError(500, "Couldn't load this conversation.");
  }

  const { error: insertError } = await supabase
    .from("messages")
    .insert({ thread_id: threadId, user_id: userId, role: "user", content: text });
  if (insertError !== null) {
    return jsonError(500, "Couldn't save your message.");
  }

  if (thread.title === DEFAULT_THREAD_TITLE) {
    const { error: titleError } = await supabase
      .from("threads")
      .update({ title: titleFromMessage(text) })
      .eq("id", threadId)
      .eq("user_id", userId);
    if (titleError !== null) {
      return jsonError(
        500,
        "Your message was saved, but the conversation title could not be updated.",
      );
    }
  }

  const input = [...history, { role: "user", content: text }].map((item): ResponsesInputItem => ({
    role: item.role === "assistant" ? "assistant" : "user",
    content: item.content,
  }));

  let stream;
  try {
    stream = await streamResponse(
      {
        model: "openai/gpt-6-astra",
        instructions: SYSTEM_PROMPT,
        input,
      },
      { signal: request.signal },
    );
  } catch (error) {
    return jsonError(502, describeGatewayError(error instanceof GatewayError ? error : null));
  }
  const gatewayStream = stream;

  const encoder = new TextEncoder();
  let clientOpen = true;
  const body = new ReadableStream<Uint8Array>({
    async start(controller): Promise<void> {
      let answer = "";
      let completed = false;
      let failed = false;
      const send = (chunk: string): void => {
        if (clientOpen) {
          try {
            controller.enqueue(encoder.encode(chunk));
          } catch {
            clientOpen = false;
          }
        }
      };
      try {
        for await (const event of gatewayStream) {
          if (event.type === "response.completed") {
            completed = true;
          }
          if (event.type === "response.output_text.delta") {
            answer += event.delta;
            send(event.delta);
          }
        }
      } catch (error) {
        failed = true;
        send(
          `${CHAT_ERROR_MARKER}${describeGatewayError(error instanceof GatewayError ? error : null)}`,
        );
      }
      if (!completed && !failed) {
        send(`${CHAT_ERROR_MARKER}The assistant did not finish its answer. Please try again.`);
      }
      if (completed && answer.length > 0) {
        const { error: saveError } = await supabase
          .from("messages")
          .insert({ thread_id: threadId, user_id: userId, role: "assistant", content: answer });
        if (saveError !== null) {
          send(`${CHAT_ERROR_MARKER}The answer couldn't be saved.`);
        }
      }
      const { error: updateError } = await supabase
        .from("threads")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", threadId)
        .eq("user_id", userId);
      if (updateError !== null) {
        send(`${CHAT_ERROR_MARKER}Couldn't update this conversation's saved time.`);
      }
      if (clientOpen) {
        controller.close();
      }
    },
    cancel(): void {
      clientOpen = false;
    },
  });

  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}
