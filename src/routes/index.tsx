import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { ReactElement } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { pageHead } from "@/lib/page-head";
import { createThread } from "@/lib/threads";
import { setPendingMessage } from "@/lib/pending-message";
import { Workspace } from "@/components/chat/workspace";
import { Welcome } from "@/components/chat/welcome";
import { Composer } from "@/components/chat/composer";
import { AuthForm } from "@/components/chat/auth-form";
import { useSession } from "@/components/chat/session";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Patchline IT support",
      "Get step-by-step help with computers, networks, and software. Your IT support companion.",
    ),
  component: Index,
});
function Index(): ReactElement {
  const [draft, setDraft] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const { user } = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  async function send(text: string): Promise<void> {
    if (user === null) {
      setAuthOpen(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const id = await createThread();
      setPendingMessage(id, text);
      await queryClient.invalidateQueries({ queryKey: ["threads"] });
      await navigate({ to: "/chat/$threadId", params: { threadId: id } });
    } catch {
      setError("Couldn't start a conversation. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Workspace>
      <div className="chat-page">
        <div className="welcome-scroll">
          <Welcome
            onChoose={(text) => {
              setDraft(text);
              inputRef.current?.focus();
            }}
          />
        </div>
        <div className="composer-area">
          {error !== null && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <Composer
            value={draft}
            onChange={setDraft}
            onSend={send}
            status={busy ? "submitted" : "ready"}
            onStop={() => {
              setBusy(false);
            }}
            inputRef={inputRef}
          />
        </div>
      </div>
      <Dialog open={authOpen} onOpenChange={setAuthOpen}>
        <DialogContent className="max-w-[420px]">
          <DialogTitle>Sign in to start a conversation</DialogTitle>
          <DialogDescription>Your IT support workspace is waiting.</DialogDescription>
          <AuthForm
            onSuccess={() => {
              setAuthOpen(false);
              inputRef.current?.focus();
            }}
          />
        </DialogContent>
      </Dialog>
    </Workspace>
  );
}
