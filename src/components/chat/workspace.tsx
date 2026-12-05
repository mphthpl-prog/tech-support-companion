import { Suspense, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  MessageSquare,
  ArrowUpRight,
  PanelLeft,
  LogOut,
  Trash2,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { threadsQueryOptions, createThread, deleteThread } from "@/lib/threads";
import { Brand } from "./brand";
import { AuthForm } from "./auth-form";
import { useSession } from "./session";

function ThreadList({
  activeId,
  onSelect,
}: {
  activeId: string | undefined;
  onSelect: () => void;
}): ReactElement {
  const { data } = useSuspenseQuery(threadsQueryOptions);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  async function remove(id: string): Promise<void> {
    if (!window.confirm("Delete this conversation and all its messages?")) {
      return;
    }
    try {
      await deleteThread(id);
      await queryClient.invalidateQueries({ queryKey: ["threads"] });
      if (activeId === id) {
        await navigate({ to: "/" });
      }
    } catch {
      toast.error("Couldn't delete this conversation.");
    }
  }
  return (
    <div className="space-y-1">
      {data.length === 0 && (
        <p className="px-2 py-3 text-xs text-muted-foreground">No conversations yet</p>
      )}
      {data.map((thread) => (
        <div
          key={thread.id}
          className={thread.id === activeId ? "thread-row active" : "thread-row"}
        >
          <Link
            to="/chat/$threadId"
            params={{ threadId: thread.id }}
            onClick={onSelect}
            className="flex min-w-0 flex-1 items-center gap-2.5 py-3 pl-2 text-[13px]"
          >
            <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{thread.title}</span>
          </Link>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 shrink-0"
                aria-label={`Delete ${thread.title}`}
                onClick={() => {
                  void remove(thread.id);
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Delete conversation</TooltipContent>
          </Tooltip>
        </div>
      ))}
    </div>
  );
}
export function Workspace({
  children,
  title = "New conversation",
  activeId,
}: {
  children: ReactNode;
  title?: string;
  activeId?: string;
}): ReactElement {
  const { user, ready } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  async function newThread(): Promise<void> {
    if (user === null) {
      await navigate({ to: "/" });
      setMenuOpen(false);
      return;
    }
    setCreating(true);
    try {
      const id = await createThread();
      await queryClient.invalidateQueries({ queryKey: ["threads"] });
      await navigate({ to: "/chat/$threadId", params: { threadId: id } });
      setMenuOpen(false);
    } catch {
      toast.error("Couldn't start a new conversation.");
    } finally {
      setCreating(false);
    }
  }
  async function signOut(): Promise<void> {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error !== null) {
      toast.error("Couldn't sign out. Please try again.");
      return;
    }
    await navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="workspace">
      {menuOpen && (
        <div
          className="sidebar-backdrop md:hidden"
          onClick={() => {
            setMenuOpen(false);
          }}
          aria-hidden="true"
        />
      )}
      <aside className={menuOpen ? "workspace-sidebar open" : "workspace-sidebar"}>
        <Link
          to="/"
          onClick={() => {
            setMenuOpen(false);
          }}
          className="mb-8 block"
        >
          <Brand />
        </Link>
        <Button
          variant="outline"
          className="new-chat-button w-full justify-between"
          disabled={creating}
          onClick={() => {
            void newThread();
          }}
        >
          <span className="flex items-center gap-2">
            <Plus className="size-4" />
            New conversation
          </span>
          <span className="text-muted-foreground">
            <ArrowUpRight className="size-4" />
          </span>
        </Button>
        <div className="mt-8 flex items-center justify-between px-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Your conversations
          </span>
          <MessageSquare className="size-3.5 text-muted-foreground" />
        </div>
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
          {user === null ? (
            <div className="px-2 pt-3 text-[13px] leading-relaxed text-muted-foreground">
              {ready ? "Your next fix starts here." : "Loading your account…"}
            </div>
          ) : (
            <Suspense
              fallback={<p className="p-2 text-xs text-muted-foreground">Loading conversations…</p>}
            >
              <ThreadList
                activeId={activeId}
                onSelect={() => {
                  setMenuOpen(false);
                }}
              />
            </Suspense>
          )}
        </div>
        <div className="sidebar-note">
          <span className="status-dot" />
          <span>Less downtime. More done.</span>
        </div>
        <div className="mt-5 border-t pt-5">
          {user === null ? (
            <Button
              variant="ghost"
              className="w-full justify-between"
              onClick={() => {
                setAuthOpen(true);
              }}
            >
              Sign in
              <ArrowUpRight className="size-4" />
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="account-avatar">{(user.email ?? "U").slice(0, 1).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{user.email}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">Personal workspace</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                title="Sign out"
                aria-label="Sign out"
                onClick={() => {
                  void signOut();
                }}
              >
                <LogOut className="size-4" />
              </Button>
            </div>
          )}
        </div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-header">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Open conversations"
              onClick={() => {
                setMenuOpen(true);
              }}
            >
              <PanelLeft />
            </Button>
            <span className="text-xs text-muted-foreground">Workspace</span>
            <ChevronRight className="size-3 text-muted-foreground" />
            <span className="truncate text-xs font-medium">{title}</span>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
              <span className="status-dot" />
              IT support assistant
            </span>
            {user === null && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setAuthOpen(true);
                }}
              >
                Sign in
                <ArrowUpRight className="size-3.5" />
              </Button>
            )}
          </div>
        </header>
        {children}
        <footer className="workspace-bottom">
          <span>PATCHLINE / IT SUPPORT</span>
          <span className="flex items-center gap-1.5">
            <span className="status-dot" />
            Ready when you are
          </span>
        </footer>
      </div>
      <Dialog open={authOpen} onOpenChange={setAuthOpen}>
        <DialogContent className="max-w-[420px]">
          <DialogTitle>Welcome to Patchline</DialogTitle>
          <DialogDescription>Your own space to get things working again.</DialogDescription>
          <AuthForm
            onSuccess={() => {
              setAuthOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
