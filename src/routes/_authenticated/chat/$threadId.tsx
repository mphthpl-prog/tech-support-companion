import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { threadMessagesQueryOptions, threadsQueryOptions } from "@/lib/threads";
import { pageHead } from "@/lib/page-head";
import { Workspace } from "@/components/chat/workspace";
import { ChatWindow } from "@/components/chat/chat-window";
import type { ReactElement } from "react";
export const Route = createFileRoute("/_authenticated/chat/$threadId")({
  head: () =>
    pageHead(
      "IT support conversation",
      "Your private, saved IT support conversation with Patchline.",
    ),
  loader: async ({ params, context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(threadsQueryOptions),
      context.queryClient.ensureQueryData(threadMessagesQueryOptions(params.threadId)),
    ]);
  },
  component: ThreadPage,
});
function ThreadPage(): ReactElement {
  const { threadId } = Route.useParams();
  const { data: messages } = useSuspenseQuery(threadMessagesQueryOptions(threadId));
  const { data: threads } = useSuspenseQuery(threadsQueryOptions);
  const title = threads.find((thread) => thread.id === threadId)?.title ?? "Conversation";
  return (
    <Workspace title={title} activeId={threadId}>
      <ChatWindow key={threadId} threadId={threadId} initialMessages={messages} />
    </Workspace>
  );
}
