"use client";

import * as React from "react";
import { ArrowDown, PanelLeft, Share2, MoreHorizontal, FolderClosed } from "lucide-react";
import type { Conversation } from "@ai-experience/core";
import { visibleMessages, branchInfo } from "@ai-experience/core/branches";
import { Badge } from "@ai-experience/primitives/display";
import { Button, IconButton } from "@ai-experience/primitives/button";
import { SimpleTooltip } from "@ai-experience/primitives/overlays";
import { cn } from "@ai-experience/primitives/utils";
import { useToast } from "@ai-experience/primitives/toast";
import { useEngineState, useExperience, useHotkey } from "../hooks";
import { useExperienceUi } from "../provider";
import { routes } from "../routes";
import { ChatComposer, type ComposerSubmitPayload } from "../composer/composer";
import { ChatMessage } from "./message";
import { WelcomeScreen, type Suggestion } from "./welcome";
import { ModelSelector } from "./model-selector";
import { ReasoningSelector } from "./reasoning-selector";
import { MenuRenderer } from "../menus/menu-renderer";
import { conversationMenuItems } from "../menus/definitions";

export interface ChatViewProps {
  conversationId?: string;
  onOpenSidebar?: () => void;
  onShare?: (conversation: Conversation) => void;
  onVoiceMode?: () => void;
  className?: string;
}

export function ChatView({
  conversationId,
  onOpenSidebar,
  onShare,
  onVoiceMode,
  className,
}: ChatViewProps) {
  const experience = useExperience();
  const { features, navigate } = useExperienceUi();
  const chat = useEngineState(experience.chat);
  const projects = useEngineState(experience.projects);
  const settings = useEngineState(experience.settings);
  const appState = useEngineState(experience.apps);
  const connectedApps = appState.apps.filter(
    (app) => appState.connections[app.id]?.status === "connected",
  );
  const [appIds, setAppIds] = React.useState<string[]>([]);
  const streamingState = chat.activeId ? chat.streaming[chat.activeId] : undefined;
  const { toast } = useToast();

  const conversation = chat.activeId ? chat.conversations[chat.activeId] : undefined;
  const project = conversation?.projectId ? projects.projects[conversation.projectId] : undefined;
  const messages = React.useMemo(
    () => (conversation ? visibleMessages(conversation) : []),
    [conversation],
  );

  const [modelId, setModelId] = React.useState<string | undefined>(
    conversation?.modelId ?? settings.defaultModelId,
  );
  const [reasoningLevel, setReasoningLevel] = React.useState<string | undefined>();
  const [toolIds, setToolIds] = React.useState<string[]>([]);
  const [draft, setDraft] = React.useState(conversation?.draft ?? "");
  const [showJump, setShowJump] = React.useState(false);

  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const nearBottomRef = React.useRef(true);

  React.useEffect(() => {
    if (conversationId && chat.activeId !== conversationId && chat.conversations[conversationId]) {
      experience.chat.selectConversation(conversationId);
    }
  }, [conversationId, chat.activeId, chat.conversations, experience]);

  React.useEffect(() => {
    setDraft(conversation?.draft ?? "");
    setModelId(conversation?.modelId ?? settings.defaultModelId);
  }, [conversation?.id, conversation?.draft, conversation?.modelId, settings.defaultModelId]);

  const scrollToBottom = React.useCallback((smooth = true) => {
    const node = scrollerRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  const lastContent = messages[messages.length - 1]?.content;
  React.useEffect(() => {
    if (nearBottomRef.current) scrollToBottom(false);
  }, [messages.length, lastContent, scrollToBottom]);

  const onScroll = () => {
    const node = scrollerRef.current;
    if (!node) return;
    const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
    nearBottomRef.current = distance < 120;
    setShowJump(distance > 240);
  };

  useHotkey(
    "o",
    () => {
      experience.chat.selectConversation(null);
      navigate(routes.chat());
    },
    { meta: true, shift: true, allowInInput: true },
  );

  const persistDraft = (value: string) => {
    setDraft(value);
    if (conversation) experience.chat.setDraft(conversation.id, value);
    else experience.chat.setDraft("new", value);
  };

  const submit = async (payload: ComposerSubmitPayload) => {
    persistDraft("");
    nearBottomRef.current = true;
    const appToolIds = payload.appIds.flatMap(
      (id) => connectedApps.find((app) => app.id === id)?.tools ?? [],
    );
    try {
      await experience.chat.send({
        text: payload.text,
        attachments: payload.attachments,
        toolIds: [...new Set([...payload.toolIds, ...appToolIds])],
        modelId,
        reasoningLevel,
        conversationId: conversation?.id,
        projectId: project?.id,
      });
      const created = experience.chat.getActiveConversation();
      if (created) navigate(routes.chat(created.id));
    } catch (error) {
      toast({
        title: "Message not sent",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "error",
      });
    }
  };

  const share = async () => {
    if (!conversation) return;
    if (onShare) {
      onShare(conversation);
      return;
    }
    try {
      const url = await experience.shareConversation(conversation.id);
      if (!url) {
        toast({
          title: "Sharing is not configured",
          description: "Provide a ShareProvider.",
          variant: "error",
        });
        return;
      }
      await navigator.clipboard?.writeText(url).catch(() => undefined);
      toast({ title: "Share link copied", description: url, variant: "success" });
    } catch (error) {
      toast({
        title: "Could not share",
        description: error instanceof Error ? error.message : undefined,
        variant: "error",
      });
    }
  };

  const lastAssistant = [...messages].reverse().find((message) => message.role === "assistant");

  const projectList = projects.order
    .map((id) => projects.projects[id])
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <div className={cn("flex h-full min-h-0 flex-col bg-ax-bg", className)}>
      <header className="flex h-12 shrink-0 items-center gap-1 px-2 sm:px-3">
        <IconButton label="Open sidebar" size="sm" className="md:hidden" onClick={onOpenSidebar}>
          <PanelLeft />
        </IconButton>
        <div className="flex min-w-0 items-center gap-2">
          <ModelSelector
            modelId={modelId ?? conversation?.modelId}
            onModelChange={(next) => {
              setModelId(next);
              if (conversation) experience.chat.setModel(conversation.id, next);
            }}
            disabled={Boolean(streamingState)}
          />
          {project ? (
            <button
              type="button"
              onClick={() => navigate(routes.project(project.id))}
              className="hidden min-w-0 items-center gap-1 rounded-full border border-ax-border px-2 py-1 text-[11px] text-ax-muted hover:bg-ax-surface-hover sm:flex"
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: project.color }}
                aria-hidden
              />
              <span className="max-w-[140px] truncate">{project.name}</span>
              <FolderClosed className="size-3" />
            </button>
          ) : null}
        </div>
        <div className="ms-auto flex items-center gap-1">
          {conversation?.temporary ? <Badge variant="outline">Temporary</Badge> : null}
          {conversation?.shared ? <Badge variant="outline">Shared</Badge> : null}
          {!conversation?.temporary ? (
            <SimpleTooltip label="Share">
              <IconButton
                label="Share conversation"
                size="sm"
                onClick={() => void share()}
                disabled={!conversation}
              >
                <Share2 />
              </IconButton>
            </SimpleTooltip>
          ) : null}
          {conversation ? (
            <MenuRenderer
              align="end"
              items={conversationMenuItems(conversation, {
                onRename: () => {},
                onShare: () => void share(),
                onPin: () => experience.chat.setPinned(conversation.id, !conversation.pinned),
                onArchive: () => experience.chat.setArchived(conversation.id, true),
                onDelete: () => {
                  experience.chat.removeConversation(conversation.id);
                  navigate(routes.chat());
                },
                onMoveToProject: (projectId) =>
                  experience.chat.moveToProject(conversation.id, projectId || undefined),
                projects: projectList,
              })}
            >
              <IconButton label="Conversation options" size="sm">
                <MoreHorizontal />
              </IconButton>
            </MenuRenderer>
          ) : null}
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollerRef}
          onScroll={onScroll}
          className="ax-scrollbar h-full overflow-y-auto overscroll-contain"
          role="log"
          aria-label="Conversation"
        >
          {!conversation || messages.length === 0 ? (
            <WelcomeScreen
              onSuggestion={(suggestion: Suggestion) => {
                persistDraft(suggestion.prompt);
                void submit({ text: suggestion.prompt, attachments: [], toolIds: [], appIds: [] });
              }}
              className="pb-4"
            />
          ) : (
            <div className="pb-8 pt-2">
              {messages.map((message, index) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  className="[content-visibility:auto] [contain-intrinsic-size:auto_120px]"
                  isLast={index === messages.length - 1}
                  streaming={Boolean(streamingState)}
                  branch={
                    message.role === "assistant"
                      ? branchInfo(conversation.messages, message.id)
                      : undefined
                  }
                  onSelectBranch={(id) => {
                    if (id) experience.chat.selectBranch(conversation.id, id);
                  }}
                  onRegenerate={() => {
                    if (message.role === "assistant")
                      void experience.chat.regenerate(message.id, { modelId });
                    else if (lastAssistant)
                      void experience.chat.regenerate(lastAssistant.id, { modelId });
                  }}
                  onEdit={(text) => void experience.chat.editMessage(message.id, text)}
                  onReadAloud={() => {
                    if (!experience.providers.tts) {
                      toast({
                        title: "Read aloud is not configured",
                        description: "Provide a TTSProvider.",
                        variant: "error",
                      });
                      return;
                    }
                    void experience.voice.speak(message.content);
                  }}
                  onShare={() => void share()}
                />
              ))}
            </div>
          )}
        </div>

        {showJump ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
            <Button
              variant="secondary"
              size="sm"
              className="pointer-events-auto rounded-full border-ax-border shadow-sm"
              onClick={() => {
                nearBottomRef.current = true;
                scrollToBottom();
              }}
            >
              <ArrowDown className="size-3.5" /> Latest
            </Button>
          </div>
        ) : null}
      </div>

      <div className="shrink-0 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-1">
        <div className="mx-auto w-full max-w-[var(--ax-content-width)]">
          <ChatComposer
            value={draft}
            onChange={persistDraft}
            onSubmit={(payload) => void submit(payload)}
            streaming={Boolean(streamingState)}
            onStop={() => experience.chat.stop(chat.activeId ?? undefined)}
            leading={
              <ReasoningSelector
                modelId={modelId ?? conversation?.modelId}
                value={reasoningLevel}
                onChange={setReasoningLevel}
                disabled={Boolean(streamingState)}
              />
            }
            selectedToolIds={toolIds}
            onSelectedToolIdsChange={(ids) => setToolIds(ids)}
            apps={connectedApps}
            selectedAppIds={appIds}
            onSelectedAppIdsChange={setAppIds}
            showTools={features.attachments}
            showVoiceMode={features.voice}
            onVoiceMode={onVoiceMode}
            placeholder={conversation ? "Message AI Experience" : "What can I help with?"}
          />
        </div>
      </div>
    </div>
  );
}
