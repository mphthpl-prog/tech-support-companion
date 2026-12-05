import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("opens each conversation at its own protected page URL", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const first = router.matchRoutes("/chat/11111111-1111-4111-8111-111111111111");
    const second = router.matchRoutes("/chat/22222222-2222-4222-8222-222222222222");
    expect(first.at(-1)?.params).toEqual({ threadId: "11111111-1111-4111-8111-111111111111" });
    expect(second.at(-1)?.params).toEqual({ threadId: "22222222-2222-4222-8222-222222222222" });
    expect(first.map((match) => match.routeId)).toContain("/_authenticated");
    expect(first.at(-1)?.routeId).toBe("/_authenticated/chat/$threadId");
  });
});
