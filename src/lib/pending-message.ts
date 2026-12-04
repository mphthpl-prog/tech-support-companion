// Holds the first message typed on the "new conversation" screen until its thread page opens.
const pending = new Map<string, string>();

export function setPendingMessage(threadId: string, text: string): void {
  pending.set(threadId, text);
}

export function takePendingMessage(threadId: string): string | null {
  const text = pending.get(threadId);
  pending.delete(threadId);
  return text ?? null;
}
