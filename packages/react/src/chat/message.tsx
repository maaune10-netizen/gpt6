"use client";

import * as React from "react";
import {
  Check,
  Copy,
  Pencil,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Square,
} from "lucide-react";
import type { Message, RichBlock } from "@ai-experience/core";
import { Badge } from "@ai-experience/primitives/display";
import { Button, IconButton } from "@ai-experience/primitives/button";
import { FileCard } from "@ai-experience/primitives/states";
import { SimpleTooltip } from "@ai-experience/primitives/overlays";
import { Textarea } from "@ai-experience/primitives/input";
import { cn } from "@ai-experience/primitives/utils";
import { useToast } from "@ai-experience/primitives/toast";
import { useOptionalExperience } from "../hooks";
import { Markdown } from "../rich/markdown";
import { RichContent } from "../rich/renderer";
import { MenuRenderer } from "../menus/menu-renderer";
import { messageMenuItems } from "../menus/definitions";

export interface ChatMessageProps {
  message: Message;
  isLast?: boolean;
  streaming?: boolean;
  branch?: { index: number; total: number; siblings: Message[] };
  onSelectBranch?: (messageId: string) => void;
  onRegenerate?: () => void;
  onEdit?: (nextText: string) => void;
  onReadAloud?: () => void;
  onShare?: () => void;
  onFeedbackChange?: (value: "up" | "down" | null) => void;
  extraBlocks?: RichBlock[];
  className?: string;
}

export function ChatMessage({
  message,
  isLast,
  streaming,
  branch,
  onSelectBranch,
  onRegenerate,
  onEdit,
  onReadAloud,
  onShare,
  onFeedbackChange,
  extraBlocks,
  className,
}: ChatMessageProps) {
  const experience = useOptionalExperience();
  const { toast } = useToast();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(message.content);
  const [copied, setCopied] = React.useState(false);
  const feedback = (message.meta?.feedback as "up" | "down" | null | undefined) ?? null;

  React.useEffect(() => {
    setDraft(message.content);
  }, [message.content]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast({ title: "Could not copy message", variant: "error" });
    }
  };

  if (message.role === "system") return null;

  if (message.role === "tool") {
    return (
      <div className={cn("mx-auto my-1 w-full max-w-[var(--ax-content-width)] px-4", className)}>
        <details className="rounded-lg border border-ax-border bg-ax-surface px-3 py-2 text-ax-sm">
          <summary className="cursor-pointer text-ax-muted">
            Tool result · {message.toolCalls?.[0]?.name ?? "tool"}
          </summary>
          <pre className="ax-scrollbar mt-2 overflow-x-auto text-[12px] text-ax-muted">
            {message.content}
          </pre>
        </details>
      </div>
    );
  }

  if (message.role === "user") {
    return (
      <div
        data-ax-message
        className={cn(
          "mx-auto flex w-full max-w-[var(--ax-content-width)] justify-end px-4 py-2",
          className,
        )}
      >
        <div className="max-w-[85%]">
          {editing ? (
            <div className="w-[min(640px,80vw)] space-y-2">
              <Textarea
                autoFocus
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={3}
                aria-label="Edit message"
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!draft.trim()}
                  onClick={() => {
                    onEdit?.(draft.trim());
                    setEditing(false);
                  }}
                >
                  Save &amp; submit
                </Button>
              </div>
            </div>
          ) : (
            <div className="group/user">
              {message.attachments?.length ? (
                <div className="mb-2 flex flex-wrap justify-end gap-2">
                  {message.attachments.map((attachment) =>
                    attachment.kind === "image" && attachment.url ? (
                      <img
                        key={attachment.id}
                        src={attachment.url}
                        alt={attachment.name}
                        className="max-h-40 rounded-xl border border-ax-border object-cover"
                      />
                    ) : (
                      <FileCard
                        key={attachment.id}
                        name={attachment.name}
                        mimeType={attachment.mimeType}
                        size={attachment.size}
                        url={attachment.url}
                      />
                    ),
                  )}
                </div>
              ) : null}
              <div className="whitespace-pre-wrap break-words rounded-[22px] bg-ax-bubble px-4 py-2.5 text-ax-lg leading-7">
                {message.content}
              </div>
              <div className="mt-1 flex justify-end gap-1 opacity-0 transition-opacity group-hover/user:opacity-100 focus-within:opacity-100">
                <SimpleTooltip label="Copy">
                  <IconButton label="Copy message" size="sm" onClick={() => void copy()}>
                    {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  </IconButton>
                </SimpleTooltip>
                {onEdit ? (
                  <SimpleTooltip label="Edit">
                    <IconButton label="Edit message" size="sm" onClick={() => setEditing(true)}>
                      <Pencil className="size-3.5" />
                    </IconButton>
                  </SimpleTooltip>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const isStreaming = message.status === "streaming";
  const showActions = !streaming || !isLast;
  const blocks = extraBlocks?.length ? [...(message.rich ?? []), ...extraBlocks] : message.rich;

  return (
    <article
      className={cn(
        "group/message mx-auto w-full max-w-[var(--ax-content-width)] px-4 py-2",
        className,
      )}
      aria-live={isStreaming ? "polite" : undefined}
      data-message-id={message.id}
    >
      <div className="flex gap-3">
        <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-ax-border bg-ax-bg">
          <span className="text-[10px] font-bold">AI</span>
        </div>
        <div className="min-w-0 flex-1">
          {message.content ? (
            <Markdown content={message.content} streaming={isStreaming && isLast} />
          ) : isStreaming ? (
            <div className="flex h-7 items-center gap-2 text-ax-base text-ax-muted">
              <span className="flex gap-1">
                <span className="size-1.5 animate-ax-blink rounded-full bg-ax-muted" />
                <span className="size-1.5 animate-ax-blink rounded-full bg-ax-muted [animation-delay:150ms]" />
                <span className="size-1.5 animate-ax-blink rounded-full bg-ax-muted [animation-delay:300ms]" />
              </span>
              Thinking
            </div>
          ) : null}

          {blocks?.length ? <RichContent blocks={blocks} className="mt-2" /> : null}

          {message.toolCalls?.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {message.toolCalls.map((call) => (
                <Badge
                  key={call.id}
                  variant={
                    call.status === "error"
                      ? "danger"
                      : call.status === "success"
                        ? "success"
                        : "outline"
                  }
                >
                  {call.name} · {call.status}
                </Badge>
              ))}
            </div>
          ) : null}

          {message.status === "error" ? (
            <div
              role="alert"
              className="mt-2 flex items-start gap-2 rounded-lg border border-ax-danger/30 bg-ax-danger/5 p-2.5 text-ax-sm text-ax-danger-soft-fg"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div className="flex-1">
                <p className="font-medium">Generation failed</p>
                {message.error ? <p className="mt-0.5 text-ax-muted">{message.error}</p> : null}
              </div>
              {onRegenerate ? (
                <Button size="sm" variant="secondary" onClick={onRegenerate}>
                  Retry
                </Button>
              ) : null}
            </div>
          ) : null}

          {message.status === "stopped" ? (
            <div className="mt-2 flex items-center gap-2 text-ax-sm text-ax-muted">
              <Square className="size-3" /> Response stopped
              {onRegenerate ? (
                <Button size="sm" variant="ghost" onClick={onRegenerate}>
                  Regenerate
                </Button>
              ) : null}
            </div>
          ) : null}

          {showActions ? (
            <div className="mt-1 flex items-center gap-0.5 text-ax-muted opacity-0 transition-opacity group-hover/message:opacity-100 focus-within:opacity-100">
              <SimpleTooltip label="Copy">
                <IconButton label="Copy response" size="sm" onClick={() => void copy()}>
                  {copied ? (
                    <Check className="size-4 text-ax-success" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </IconButton>
              </SimpleTooltip>
              {onRegenerate ? (
                <SimpleTooltip label="Regenerate">
                  <IconButton label="Regenerate response" size="sm" onClick={onRegenerate}>
                    <RefreshCw className="size-4" />
                  </IconButton>
                </SimpleTooltip>
              ) : null}
              <SimpleTooltip label="Good response">
                <IconButton
                  label="Good response"
                  size="sm"
                  aria-pressed={feedback === "up"}
                  className={cn(feedback === "up" && "text-ax-accent")}
                  onClick={() => {
                    const next = feedback === "up" ? null : "up";
                    onFeedbackChange?.(next);
                    if (experience)
                      experience.chat.setFeedback(message.conversationId, message.id, next);
                  }}
                >
                  <ThumbsUp className="size-4" />
                </IconButton>
              </SimpleTooltip>
              <SimpleTooltip label="Bad response">
                <IconButton
                  label="Bad response"
                  size="sm"
                  aria-pressed={feedback === "down"}
                  className={cn(feedback === "down" && "text-ax-danger-soft-fg")}
                  onClick={() => {
                    const next = feedback === "down" ? null : "down";
                    onFeedbackChange?.(next);
                    if (experience)
                      experience.chat.setFeedback(message.conversationId, message.id, next);
                  }}
                >
                  <ThumbsDown className="size-4" />
                </IconButton>
              </SimpleTooltip>
              {onReadAloud ? (
                <SimpleTooltip label="Read aloud">
                  <IconButton label="Read aloud" size="sm" onClick={onReadAloud}>
                    <Volume2 className="size-4" />
                  </IconButton>
                </SimpleTooltip>
              ) : null}
              <MenuRenderer
                align="start"
                side="top"
                items={messageMenuItems({
                  onCopy: () => void copy(),
                  onRegenerate,
                  onFeedback: (value) => {
                    onFeedbackChange?.(value);
                    if (experience)
                      experience.chat.setFeedback(message.conversationId, message.id, value);
                  },
                  onReadAloud,
                  onShare,
                  feedback,
                })}
              >
                <IconButton label="More actions" size="sm">
                  <MoreHorizontal className="size-4" />
                </IconButton>
              </MenuRenderer>
            </div>
          ) : null}

          {branch && branch.total > 1 ? (
            <div className="mt-1 flex items-center gap-1 text-ax-sm text-ax-muted">
              <IconButton
                label="Previous response"
                size="sm"
                disabled={branch.index <= 0}
                onClick={() => onSelectBranch?.(branch.siblings[branch.index - 1]?.id ?? "")}
              >
                <ChevronLeft className="size-4" />
              </IconButton>
              <span>
                {branch.index + 1}/{branch.total}
              </span>
              <IconButton
                label="Next response"
                size="sm"
                disabled={branch.index >= branch.total - 1}
                onClick={() => onSelectBranch?.(branch.siblings[branch.index + 1]?.id ?? "")}
              >
                <ChevronRight className="size-4" />
              </IconButton>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
