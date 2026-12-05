import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { pageHead } from "@/lib/page-head";
import { Brand } from "@/components/chat/brand";
import { AuthForm } from "@/components/chat/auth-form";
import { useSession } from "@/components/chat/session";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight } from "lucide-react";
export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead(
      "Sign in",
      "Sign in to your Patchline account and continue your saved IT support conversations.",
    ),
  component: AuthPage,
});
function AuthPage(): ReactElement {
  const navigate = useNavigate();
  const { user } = useSession();
  return (
    <main className="auth-page">
      <Link
        to="/"
        className="absolute left-6 top-6 flex items-center gap-2 text-sm text-muted-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to workspace
      </Link>
      <div className="w-full max-w-[380px]">
        <div className="mb-8">
          <Brand large />
        </div>
        <h1 className="mb-2 text-center text-2xl font-medium">Welcome to your workspace</h1>
        <p className="mb-8 text-center text-sm text-muted-foreground">
          Let’s pick up where you left off.
        </p>
        {user === null ? (
          <AuthForm
            onSuccess={() => {
              void navigate({ to: "/" });
            }}
          />
        ) : (
          <Button
            className="w-full"
            onClick={() => {
              void navigate({ to: "/" });
            }}
          >
            Continue to workspace
            <ArrowRight />
          </Button>
        )}
      </div>
    </main>
  );
}
