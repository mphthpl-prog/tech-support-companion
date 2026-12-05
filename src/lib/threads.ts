import { queryOptions } from "@tanstack/react-query";
import type { UIMessage } from "ai";
import { listThreads, getThreadMessages, addThread, removeThread } from "./threads.functions";

export interface ThreadSummary {
  id: string;
  title: string;
  updatedAt: string;
}
export const threadsQueryOptions = queryOptions({
  queryKey: ["threads"],
  queryFn: () => listThreads(),
});
function buildThreadMessagesQueryOptions(threadId: string) {
  return queryOptions({
    queryKey: ["threads", threadId, "messages"],
    queryFn: async (): Promise<Array<UIMessage>> => {
      const rows = await getThreadMessages({ data: { threadId } });
      return rows.map((row): UIMessage => ({
        id: row.id,
        role: row.role === "assistant" ? "assistant" : "user",
        parts: [{ type: "text", text: row.content }],
      }));
    },
  });
}
export function threadMessagesQueryOptions(
  threadId: string,
): ReturnType<typeof buildThreadMessagesQueryOptions> {
  return buildThreadMessagesQueryOptions(threadId);
}
export function createThread(): Promise<string> {
  return addThread();
}
export async function deleteThread(threadId: string): Promise<void> {
  await removeThread({ data: { threadId } });
}
