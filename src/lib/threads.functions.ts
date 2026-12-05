import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { DEFAULT_THREAD_TITLE } from "./chat-shared";

const threadSchema = z.object({ threadId: z.uuid() });

export const listThreads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("threads")
      .select("id, title, updated_at")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false });
    if (error !== null) {
      throw new Error("Couldn't load your conversations.");
    }
    return data.map((row) => ({ id: row.id, title: row.title, updatedAt: row.updated_at }));
  });

export const getThreadMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: { threadId: string }) => threadSchema.parse(input))
  .handler(async ({ context, data: input }) => {
    const { data: thread, error: threadError } = await context.supabase
      .from("threads")
      .select("id")
      .eq("id", input.threadId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (threadError !== null) {
      throw new Error("Couldn't load this conversation.");
    }
    if (thread === null) {
      throw new Error("This conversation no longer exists or isn't yours.");
    }
    const { data, error } = await context.supabase
      .from("messages")
      .select("id, role, content")
      .eq("thread_id", input.threadId)
      .eq("user_id", context.userId)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });
    if (error !== null) {
      throw new Error("Couldn't load your messages.");
    }
    return data;
  });

export const addThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("threads")
      .insert({ title: DEFAULT_THREAD_TITLE, user_id: context.userId })
      .select("id")
      .single();
    if (error !== null) {
      throw new Error("Couldn't start a conversation.");
    }
    return data.id;
  });

export const removeThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { threadId: string }) => threadSchema.parse(input))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("threads")
      .delete()
      .eq("id", data.threadId)
      .eq("user_id", context.userId);
    if (error !== null) {
      throw new Error("Couldn't delete this conversation.");
    }
  });
