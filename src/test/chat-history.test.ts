import { describe, expect, it } from "vitest";
import { restoreMessages } from "@/lib/chat-messages";
import { setPendingMessage, takePendingMessage } from "@/lib/pending-message";

describe("Conversation history", () => {
  it("restores saved messages with their IDs, roles, and text parts in order", () => {
    const restored = restoreMessages([
      {
        id: "11111111-1111-4111-8111-111111111111",
        role: "user",
        content: "My Wi-Fi is disconnected",
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        role: "assistant",
        content: "First, check whether Wi-Fi is enabled.",
      },
    ]);
    expect(restored).toEqual([
      {
        id: "11111111-1111-4111-8111-111111111111",
        role: "user",
        parts: [{ type: "text", text: "My Wi-Fi is disconnected" }],
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        role: "assistant",
        parts: [{ type: "text", text: "First, check whether Wi-Fi is enabled." }],
      },
    ]);
  });
  it("keeps first messages separate and consumes each only once", () => {
    setPendingMessage("wifi-thread", "My Wi-Fi is disconnected");
    setPendingMessage("printer-thread", "My printer is offline");
    expect(takePendingMessage("wifi-thread")).toBe("My Wi-Fi is disconnected");
    expect(takePendingMessage("wifi-thread")).toBeNull();
    expect(takePendingMessage("printer-thread")).toBe("My printer is offline");
  });
});
