import type { UIMessage } from "ai";
import type { Tables } from "@/integrations/supabase/types";
export function restoreMessages(
  rows: Array<Pick<Tables<"messages">, "id" | "role" | "content">>,
): Array<UIMessage> {
  return rows.map((row): UIMessage => ({
    id: row.id,
    role: row.role === "assistant" ? "assistant" : "user",
    parts: [{ type: "text", text: row.content }],
  }));
}
