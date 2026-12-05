import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_THREAD_TITLE } from "./chat-shared";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export interface ThreadSummary {
  id: string;
  title: string;
  updatedAt: string;
}

export const threadsQueryOptions = queryOptions({
  queryKey: ["threads"],
  queryFn: async (): Promise<Array<ThreadSummary>> => {
    const { data, error } = await supabase
      .from("threads")
      .select("id, title, updated_at")
      .order("updated_at", { ascending: false });
    if (error !== null) {
      throw new Error("Couldn't load your conversations.");
    }
    return data.map((row) => ({ id: row.id, title: row.title, updatedAt: row.updated_at }));
  },
});

function buildThreadMessagesQueryOptions(threadId: string) {
  return queryOptions({
    queryKey: ["threads", threadId, "messages"],
    queryFn: async (): Promise<Array<ChatMessage>> => {
      const { data: thread, error: threadError } = await supabase
        .from("threads")
        .select("id")
        .eq("id", threadId)
        .maybeSingle();
      if (threadError !== null || thread === null) {
        throw notFound();
      }
      const { data, error } = await supabase
        .from("messages")
        .select("id, role, content")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true });
      if (error !== null) {
        throw new Error("Couldn't load this conversation.");
      }
      return data.map((row) => ({
        id: row.id,
        role: row.role === "assistant" ? "assistant" : "user",
        content: row.content,
      }));
    },
  });
}

export async function createThread(): Promise<string> {
  const { data, error } = await supabase
    .from("threads")
    .insert({ title: DEFAULT_THREAD_TITLE })
    .select("id")
    .single();
  if (error !== null) {
    throw new Error("Couldn't start a new conversation.");
  }
  return data.id;
}

export async function deleteThread(threadId: string): Promise<void> {
  const { error } = await supabase.from("threads").delete().eq("id", threadId);
  if (error !== null) {
    throw new Error("Couldn't delete this conversation.");
  }
}

export function threadMessagesQueryOptions(
  threadId: string,
): ReturnType<typeof buildThreadMessagesQueryOptions> {
  return buildThreadMessagesQueryOptions(threadId);
}
