import type { ReactElement, RefObject } from "react";
import type { ChatStatus } from "ai";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { ShieldCheck } from "lucide-react";
export function Composer({
  value,
  onChange,
  onSend,
  status,
  onStop,
  inputRef,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: (text: string) => Promise<void>;
  status: ChatStatus;
  onStop: () => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}): ReactElement {
  const busy = status === "submitted" || status === "streaming";
  return (
    <div className="w-full">
      <PromptInput
        className="chat-composer"
        onSubmit={async ({ text }): Promise<void> => {
          if (text.trim() === "" || busy) {
            return;
          }
          await onSend(text.trim());
        }}
      >
        <PromptInputTextarea
          ref={inputRef}
          aria-label="Describe your IT problem"
          placeholder="Describe your IT problem…"
          value={value}
          onChange={(event) => {
            onChange(event.currentTarget.value);
          }}
          maxLength={8000}
          disabled={busy}
        />
        <PromptInputFooter>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5" />
            IT support, one step at a time
          </span>
          <PromptInputSubmit
            className="size-9"
            status={status}
            onStop={onStop}
            disabled={!busy && value.trim() === ""}
          />
        </PromptInputFooter>
      </PromptInput>
      <p className="mt-3 text-center text-[11px] text-muted-foreground">
        Double-check important advice. Never share passwords or sensitive information.
      </p>
    </div>
  );
}
