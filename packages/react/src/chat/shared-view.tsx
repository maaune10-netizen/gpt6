"use client";

import * as React from "react";
import { Eye, Link2Off } from "lucide-react";
import type { Conversation } from "@ai-experience/core";
import { visibleMessages } from "@ai-experience/core/branches";
import { Badge, Spinner } from "@ai-experience/primitives/display";
import { Button } from "@ai-experience/primitives/button";
import { EmptyState } from "@ai-experience/primitives/states";
import { useExperience } from "../hooks";
import { useExperienceUi } from "../provider";
import { routes } from "../routes";
import { ChatMessage } from "./message";

export interface SharedViewProps {
  token: string;
}

/** Read-only conversation resolved by a ShareProvider. */
export function SharedView({ token }: SharedViewProps) {
  const experience = useExperience();
  const { navigate } = useExperienceUi();
  const [state, setState] = React.useState<
    | { status: "loading" }
    | { status: "missing" }
    | { status: "error"; message: string }
    | { status: "ready"; conversation: Conversation }
  >({ status: "loading" });

  React.useEffect(() => {
    let cancelled = false;
    const provider = experience.providers.share;
    if (!provider?.resolveShared) {
      setState({ status: "missing" });
      return;
    }
    provider
      .resolveShared(token)
      .then((shared) => {
        if (cancelled) return;
        setState(
          shared ? { status: "ready", conversation: shared.conversation } : { status: "missing" },
        );
      })
      .catch((error: unknown) => {
        if (!cancelled)
          setState({
            status: "error",
            message: error instanceof Error ? error.message : "Unknown error",
          });
      });
    return () => {
      cancelled = true;
    };
  }, [experience, token]);

  if (state.status === "loading") {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-ax-sm text-ax-muted">
        <Spinner /> Loading shared conversation…
      </div>
    );
  }

  if (state.status === "missing" || state.status === "error") {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <EmptyState
          icon={<Link2Off />}
          title={
            state.status === "missing" ? "This link is not available" : "Could not load this link"
          }
          description={
            state.status === "missing"
              ? "The link may have been revoked, or this deployment has no share provider that can resolve it."
              : state.message
          }
          action={<Button onClick={() => navigate(routes.chat())}>Start a new chat</Button>}
        />
      </div>
    );
  }

  const messages = visibleMessages(state.conversation);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-ax-border px-4">
        <Eye className="size-4 text-ax-muted" />
        <h1 className="min-w-0 flex-1 truncate text-ax-base font-medium">
          {state.conversation.title}
        </h1>
        <Badge variant="outline">Shared · read-only</Badge>
      </header>
      <div
        className="ax-scrollbar min-h-0 flex-1 overflow-y-auto py-4"
        role="log"
        aria-label="Shared conversation"
      >
        {messages.map((message) => (
          <ChatMessage key={message.id} message={message} />
        ))}
      </div>
      <footer className="border-t border-ax-border px-4 py-2 text-center text-[11px] text-ax-muted">
        Shared from an AI Experience deployment.
      </footer>
    </div>
  );
}
