"use client";

import * as React from "react";
import { Archive, ArchiveRestore, ArrowLeft, Trash2 } from "lucide-react";
import type { Conversation } from "@ai-experience/core";
import { Button, IconButton } from "@ai-experience/primitives/button";
import { ConfirmDialog } from "@ai-experience/primitives/dialog";
import { EmptyState } from "@ai-experience/primitives/states";
import { SimpleTooltip } from "@ai-experience/primitives/overlays";
import { useToast } from "@ai-experience/primitives/toast";
import { useEngineState, useExperience } from "../hooks";
import { useExperienceUi } from "../provider";
import { routes } from "../routes";

/** Archive management: restore or permanently delete archived chats. */
export function ArchivedPage() {
  const experience = useExperience();
  const { navigate } = useExperienceUi();
  const chat = useEngineState(experience.chat);
  const { toast } = useToast();
  const [deleting, setDeleting] = React.useState<Conversation | null>(null);

  const archived = chat.order
    .map((id) => chat.conversations[id])
    .filter((conversation): conversation is Conversation => Boolean(conversation?.archived));

  return (
    <div className="ax-scrollbar h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-5 py-8">
        <button
          type="button"
          onClick={() => navigate(routes.chat())}
          className="mb-5 flex items-center gap-1 text-ax-sm text-ax-muted hover:text-ax-fg"
        >
          <ArrowLeft className="size-3.5" /> Back to chats
        </button>
        <header>
          <h1 className="text-ax-2xl font-semibold">Archived chats</h1>
          <p className="mt-1 text-ax-base text-ax-muted">
            Restore a conversation to the sidebar, or delete it permanently.
          </p>
        </header>

        {archived.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-ax-border">
            <EmptyState
              icon={<Archive />}
              title="No archived chats"
              description="Archive a conversation from its three-dot menu to see it here."
              action={<Button onClick={() => navigate(routes.chat())}>Go to chats</Button>}
            />
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-ax-border rounded-xl border border-ax-border">
            {archived.map((conversation) => (
              <li key={conversation.id} className="flex items-center gap-2 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => {
                    experience.chat.selectConversation(conversation.id);
                    navigate(routes.chat(conversation.id));
                  }}
                  className="min-w-0 flex-1 text-start"
                  aria-label={conversation.title}
                >
                  <span className="block truncate text-ax-base font-medium">
                    {conversation.title}
                  </span>
                  <span className="block text-[11px] text-ax-muted">
                    Updated {new Date(conversation.updatedAt).toLocaleDateString()}
                  </span>
                </button>
                <SimpleTooltip label="Restore">
                  <IconButton
                    label={`Restore ${conversation.title}`}
                    size="sm"
                    onClick={() => {
                      experience.chat.setArchived(conversation.id, false);
                      toast({ title: "Chat restored", variant: "success" });
                    }}
                  >
                    <ArchiveRestore className="size-4" />
                  </IconButton>
                </SimpleTooltip>
                <SimpleTooltip label="Delete permanently">
                  <IconButton
                    label={`Delete ${conversation.title}`}
                    size="sm"
                    className="text-ax-danger"
                    onClick={() => setDeleting(conversation)}
                  >
                    <Trash2 className="size-4" />
                  </IconButton>
                </SimpleTooltip>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this chat permanently?"
        description="The conversation and its branches will be removed. This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deleting) return;
          experience.chat.removeConversation(deleting.id);
          setDeleting(null);
          toast({ title: "Chat deleted" });
        }}
      />
    </div>
  );
}
