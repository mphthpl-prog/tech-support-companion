import type { ReactElement } from "react";
import { cn } from "@/lib/utils";
export function Brand({ large = false }: { large?: boolean }): ReactElement {
  return (
    <div className={cn("flex items-center gap-3", large ? "flex-col gap-5" : "")}>
      <img src="/patchline-mark.svg" alt="" className={large ? "size-16" : "size-9"} />
      <span className={large ? "text-4xl font-semibold" : "text-xl font-semibold"}>
        Patchline<span className="text-primary">.</span>
      </span>
    </div>
  );
}
