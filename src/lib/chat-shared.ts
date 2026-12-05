export const CHAT_ERROR_MARKER = "\u0000ERROR:";
export const DEFAULT_THREAD_TITLE = "New conversation";

export function titleFromMessage(text: string): string {
  const firstLine = text.trim().split("\n")[0] ?? "";
  const clean = firstLine.replaceAll(/\s+/gu, " ").trim();
  if (clean.length === 0) {
    return DEFAULT_THREAD_TITLE;
  }
  return clean.length > 60 ? `${clean.slice(0, 57).trimEnd()}…` : clean;
}

export interface StreamPiece {
  text: string;
  error: string | null;
}

export function splitStreamText(raw: string): StreamPiece {
  const index = raw.indexOf(CHAT_ERROR_MARKER);
  if (index === -1) {
    return { text: raw, error: null };
  }
  return { text: raw.slice(0, index), error: raw.slice(index + CHAT_ERROR_MARKER.length) };
}
