import type { ReactElement } from "react";
import { Laptop, Wifi, AppWindow, KeyRound, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand } from "./brand";
const suggestions = [
  {
    title: "Computer running slow",
    text: "My computer is running slowly. Can you help me troubleshoot?",
    label: "Computers & devices",
    Icon: Laptop,
  },
  {
    title: "Wi-Fi won't connect",
    text: "My device won't connect to Wi-Fi. Where should I start?",
    label: "Networks & connectivity",
    Icon: Wifi,
  },
  {
    title: "An app keeps crashing",
    text: "An app keeps crashing when I open it. How can I fix it?",
    label: "Software & applications",
    Icon: AppWindow,
  },
  {
    title: "Trouble signing in",
    text: "I'm having trouble signing in to an account. What can I check safely?",
    label: "Accounts & access",
    Icon: KeyRound,
  },
];
export function Welcome({ onChoose }: { onChoose: (text: string) => void }): ReactElement {
  return (
    <section className="welcome">
      <div className="welcome-brand">
        <Brand large />
      </div>
      <p className="mt-6 text-center text-xs font-medium uppercase tracking-[0.14em] text-primary">
        YOUR IT SUPPORT COMPANION
      </p>
      <h1 className="mt-3 text-center text-3xl font-medium sm:text-4xl">
        What’s giving you trouble?
      </h1>
      <p className="mt-3 text-center text-sm leading-relaxed text-muted-foreground">
        Big tech headaches. Small, clear steps.
        <br className="sm:hidden" /> Let’s figure it out together.
      </p>
      <div className="suggestion-grid">
        {suggestions.map(({ title, text, label, Icon }) => (
          <Button
            key={title}
            variant="outline"
            className="suggestion"
            onClick={() => {
              onChoose(text);
            }}
          >
            <div className="suggestion-icon">
              <Icon className="size-4" />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="text-[13px] font-medium">{title}</p>
              <p className="mt-1 text-[11px] font-normal text-muted-foreground">{label}</p>
            </div>
            <ArrowUpRight className="size-3.5 text-muted-foreground" />
          </Button>
        ))}
      </div>
    </section>
  );
}
