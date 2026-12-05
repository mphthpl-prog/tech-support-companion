import { z } from "zod";
import { useState } from "react";
import type { ReactElement, SubmitEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, LoaderCircle } from "lucide-react";

function GoogleMark(): ReactElement {
  return (
    <svg
      aria-hidden="true"
      className="size-[18px]"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}
export function AuthForm({ onSuccess }: { onSuccess: () => void }): ReactElement {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const navigate = useNavigate();
  async function social(provider: "google" | "lovable"): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error !== undefined && result.error !== null) {
        setError(result.error.message);
        return;
      }
      if (result.redirected === true) {
        return;
      }
      onSuccess();
      await navigate({ to: "/" });
    } catch {
      setError("Sign-in couldn't be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const data = new FormData(event.currentTarget);
    const parsed = z
      .object({ email: z.email(), password: z.string().min(1) })
      .safeParse(Object.fromEntries(data));
    if (!parsed.success) {
      setError("Enter a valid email address and password.");
      setBusy(false);
      return;
    }
    const { email, password } = parsed.data;
    try {
      if (mode === "signup") {
        const result = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (result.error !== null) {
          setError(result.error.message);
          return;
        }
        if (result.data.session === null) {
          setNotice("Check your email to confirm your account, then sign in.");
          return;
        }
      } else {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error !== null) {
          setError(result.error.message);
          return;
        }
      }
      onSuccess();
      await navigate({ to: "/" });
    } catch {
      setError("Couldn't sign in right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-5">
      <div className="flex border-b">
        <Button
          variant="ghost"
          className={mode === "signin" ? "auth-tab selected" : "auth-tab"}
          onClick={() => {
            setMode("signin");
            setError(null);
            setNotice(null);
          }}
        >
          Sign in
        </Button>
        <Button
          variant="ghost"
          className={mode === "signup" ? "auth-tab selected" : "auth-tab"}
          onClick={() => {
            setMode("signup");
            setError(null);
            setNotice(null);
          }}
        >
          Create account
        </Button>
      </div>
      <div className="space-y-2">
        <Button
          className="google-button w-full"
          variant="outline"
          disabled={busy}
          onClick={() => {
            void social("google");
          }}
        >
          <GoogleMark />
          Continue with Google
        </Button>
        <Button
          className="w-full"
          variant="outline"
          disabled={busy}
          onClick={() => {
            void social("lovable");
          }}
        >
          <img src="/patchline-mark.svg" className="size-[18px]" alt="" />
          Continue with Lovable
        </Button>
      </div>
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or with email
        <span className="h-px flex-1 bg-border" />
      </div>
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        className="space-y-4"
      >
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            minLength={mode === "signup" ? 8 : 1}
            required
          />
        </div>
        {error !== null && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {notice !== null && (
          <p role="status" className="text-sm text-primary">
            {notice}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
          {mode === "signin" ? "Sign in" : "Create account"}
        </Button>
      </form>
    </div>
  );
}
