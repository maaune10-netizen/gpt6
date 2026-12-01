"use client";

import * as React from "react";
import { ArrowUp, Square, Mic, AudioLines, X, Paperclip } from "lucide-react";
import type {
  AppDefinition,
  Attachment,
  StorageProvider,
  ToolDefinition,
  VoiceEngineState,
} from "@ai-experience/core";
import { DEFAULT_SETTINGS } from "@ai-experience/core/types";
import { createId, nowIso } from "@ai-experience/core/utils";
import { Badge, Progress } from "@ai-experience/primitives/display";
import { FileCard } from "@ai-experience/primitives/states";
import { IconButton } from "@ai-experience/primitives/button";
import { SimpleTooltip } from "@ai-experience/primitives/overlays";
import { cn } from "@ai-experience/primitives/utils";
import { useToast } from "@ai-experience/primitives/toast";
import { useOptionalEngineState, useOptionalExperience, useLatest } from "../hooks";
import { PlusMenu } from "./plus-menu";

export interface ComposerSubmitPayload {
  text: string;
  attachments: Attachment[];
  toolIds: string[];
  appIds: string[];
}

export interface ChatComposerProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSubmit: (payload: ComposerSubmitPayload) => void | Promise<void>;
  streaming?: boolean;
  onStop?: () => void;
  attachments?: Attachment[];
  onAttachmentsChange?: (attachments: Attachment[]) => void;
  selectedToolIds?: string[];
  onSelectedToolIdsChange?: (ids: string[]) => void;
  tools?: ToolDefinition[];
  /** Connected apps available to this composer. */
  apps?: AppDefinition[];
  selectedAppIds?: string[];
  onSelectedAppIdsChange?: (ids: string[]) => void;
  /** Storage override for standalone use; defaults to the experience provider. */
  storage?: StorageProvider;
  placeholder?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  maxLength?: number;
  maxFileSizeMb?: number;
  accept?: string;
  showTools?: boolean;
  showDictation?: boolean;
  showVoiceMode?: boolean;
  onVoiceMode?: () => void;
  dictationLanguage?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}

const DEFAULT_ACCEPT = "image/*,.pdf,.txt,.md,.csv,.json,.docx,.xlsx";

const FALLBACK_VOICE: VoiceEngineState = {
  status: "idle",
  mode: null,
  transcript: "",
  interim: "",
  error: null,
  muted: false,
  available: { stt: false, tts: false, realtime: false },
};

const FALLBACK_SETTINGS = DEFAULT_SETTINGS;

/**
 * Standalone message composer.
 * Works inside an ExperienceProvider (tools, uploads and voice are picked up
 * automatically) or completely on its own with explicit props.
 */
export function ChatComposer({
  value,
  defaultValue = "",
  onChange,
  onSubmit,
  streaming = false,
  onStop,
  attachments,
  onAttachmentsChange,
  selectedToolIds,
  onSelectedToolIdsChange,
  tools,
  apps = [],
  selectedAppIds,
  onSelectedAppIdsChange,
  storage: storageOverride,
  placeholder = "Message AI Experience",
  disabled = false,
  autoFocus = false,
  maxLength = 32_000,
  maxFileSizeMb = 20,
  accept = DEFAULT_ACCEPT,
  showTools = true,
  showDictation = true,
  showVoiceMode = true,
  onVoiceMode,
  dictationLanguage,
  leading,
  trailing,
  className,
  ariaLabel = "Message composer",
}: ChatComposerProps) {
  const experience = useOptionalExperience();
  const voice = useOptionalEngineState(experience?.voice, FALLBACK_VOICE);
  const settings = useOptionalEngineState(experience?.settings, FALLBACK_SETTINGS);
  const { toast } = useToast();

  const [internalText, setInternalText] = React.useState(defaultValue);
  const text = value ?? internalText;
  const [internalAttachments, setInternalAttachments] = React.useState<Attachment[]>([]);
  const files = attachments ?? internalAttachments;
  const filesRef = React.useRef(files);
  filesRef.current = files;
  const [internalTools, setInternalTools] = React.useState<string[]>([]);
  const toolIds = selectedToolIds ?? internalTools;
  const [internalAppIds, setInternalAppIds] = React.useState<string[]>([]);
  const appIds = selectedAppIds ?? internalAppIds;
  const [dragging, setDragging] = React.useState(false);
  const dragDepth = React.useRef(0);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const fileSources = React.useRef(new Map<string, File>());
  const uploadControllers = React.useRef(new Map<string, AbortController>());

  const availableTools = tools ?? experience?.tools.list() ?? [];
  const onSubmitRef = useLatest(onSubmit);

  const setText = (next: string) => {
    if (value === undefined) setInternalText(next);
    onChange?.(next);
  };

  const setFiles = (next: Attachment[] | ((current: Attachment[]) => Attachment[])) => {
    const resolved = typeof next === "function" ? next(filesRef.current) : next;
    filesRef.current = resolved;
    if (attachments === undefined) setInternalAttachments(resolved);
    onAttachmentsChange?.(resolved);
  };

  const setToolIds = (next: string[]) => {
    if (selectedToolIds === undefined) setInternalTools(next);
    onSelectedToolIdsChange?.(next);
  };

  const setAppIds = (next: string[]) => {
    if (selectedAppIds === undefined) setInternalAppIds(next);
    onSelectedAppIdsChange?.(next);
  };

  React.useEffect(() => {
    if (!autoFocus) return;
    textareaRef.current?.focus();
  }, [autoFocus]);

  const resize = React.useCallback(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 208)}px`;
  }, []);

  React.useLayoutEffect(resize, [text, resize]);

  const removeFile = (id: string) => {
    uploadControllers.current.get(id)?.abort();
    uploadControllers.current.delete(id);
    fileSources.current.delete(id);
    setFiles((current) => current.filter((item) => item.id !== id));
  };

  const retryFile = (id: string) => {
    const source = fileSources.current.get(id);
    setFiles((current) => current.filter((item) => item.id !== id));
    uploadControllers.current.delete(id);
    fileSources.current.delete(id);
    if (source) void uploadFiles([source]);
  };

  const uploadFiles = async (incoming: File[]) => {
    if (!incoming.length) return;
    const accepted: File[] = [];
    for (const file of incoming) {
      if (file.size > maxFileSizeMb * 1024 * 1024) {
        toast({
          title: `${file.name} is too large`,
          description: `Maximum size is ${maxFileSizeMb} MB.`,
          variant: "error",
        });
        continue;
      }
      accepted.push(file);
    }
    if (!accepted.length) return;

    for (const file of accepted) {
      const id = createId("att");
      const draft: Attachment = {
        id,
        kind: file.type.startsWith("image/")
          ? "image"
          : file.type.startsWith("audio/")
            ? "audio"
            : "file",
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        url: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
        status: "uploading",
        progress: 0,
        createdAt: nowIso(),
      };
      setFiles([...filesRef.current, draft]);
      fileSources.current.set(id, file);
      const controller = new AbortController();
      uploadControllers.current.set(id, controller);

      const storage = storageOverride ?? experience?.providers.storage;
      try {
        if (!storage) {
          setFiles((current) =>
            current.map((item) =>
              item.id === id ? { ...item, status: "ready", progress: 100 } : item,
            ),
          );
          continue;
        }
        const stored = await storage.upload(file, {
          signal: controller.signal,
          onProgress: (progress) =>
            setFiles((current) =>
              current.map((item) => (item.id === id ? { ...item, progress } : item)),
            ),
        });
        setFiles((current) =>
          current.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: "ready",
                  progress: 100,
                  url: item.url ?? stored.url,
                  storageKey: stored.key,
                }
              : item,
          ),
        );
      } catch (error) {
        const aborted = error instanceof DOMException && error.name === "AbortError";
        setFiles((current) =>
          aborted
            ? current.filter((item) => item.id !== id)
            : current.map((item) =>
                item.id === id
                  ? {
                      ...item,
                      status: "error",
                      error: error instanceof Error ? error.message : "Upload failed",
                    }
                  : item,
              ),
        );
        if (!aborted) {
          toast({
            title: `Could not upload ${file.name}`,
            description: error instanceof Error ? error.message : undefined,
            variant: "error",
          });
        }
      } finally {
        uploadControllers.current.delete(id);
      }
    }
  };

  const canSend =
    (text.trim().length > 0 || files.some((file) => file.status === "ready")) && !disabled;

  const submit = () => {
    if (streaming) {
      onStop?.();
      return;
    }
    if (!canSend) return;
    const payload: ComposerSubmitPayload = {
      text: text.trim(),
      attachments: files.filter((file) => file.status === "ready"),
      toolIds,
      appIds,
    };
    void onSubmitRef.current(payload);
    setText("");
    setFiles([]);
    if (appIds.length) setAppIds([]);
  };

  const toggleTool = (toolId: string, enabled: boolean) => {
    setToolIds(
      enabled ? [...new Set([...toolIds, toolId])] : toolIds.filter((id) => id !== toolId),
    );
  };

  const toggleApp = (appId: string, enabled: boolean) => {
    setAppIds(enabled ? [...new Set([...appIds, appId])] : appIds.filter((id) => id !== appId));
  };

  const dictation = voice.available.stt;
  const listening = voice.status === "listening" && voice.mode === "dictation";

  return (
    <div
      data-onboarding="composer"
      className={cn("w-full", className)}
      onDragEnter={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        dragDepth.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        void uploadFiles([...event.dataTransfer.files]);
      }}
    >
      <div
        className={cn(
          "relative rounded-[28px] border border-ax-border bg-ax-composer shadow-composer transition-colors focus-within:border-ax-border-strong",
          dragging && "border-ax-accent bg-ax-surface-hover",
        )}
      >
        {dragging ? (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-[28px] bg-ax-bg/80 text-ax-base font-medium">
            Drop files to attach
          </div>
        ) : null}

        {files.length > 0 ? (
          <div className="flex flex-wrap gap-2 px-3 pt-3">
            {files.map((file) => (
              <div key={file.id} className="relative">
                {file.kind === "image" && file.url ? (
                  <div className="group relative size-[72px] overflow-hidden rounded-xl border border-ax-border">
                    <img src={file.url} alt={file.name} className="size-full object-cover" />
                    {file.status === "uploading" ? (
                      <div className="absolute inset-x-1 bottom-1">
                        <Progress value={file.progress} />
                      </div>
                    ) : null}
                    <button
                      type="button"
                      aria-label={`Remove ${file.name}`}
                      onClick={() => removeFile(file.id)}
                      className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ) : (
                  <FileCard
                    name={file.name}
                    mimeType={file.mimeType}
                    size={file.size}
                    url={file.url}
                    removing={file.status === "uploading"}
                    onRemove={() => removeFile(file.id)}
                  />
                )}
                {file.status === "error" ? (
                  <div className="mt-1 max-w-[200px]">
                    <p role="alert" className="text-[11px] text-ax-danger-soft-fg">
                      {file.error ?? "Upload failed"}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => retryFile(file.id)}
                        className="font-medium text-ax-link hover:underline"
                      >
                        Retry
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFile(file.id)}
                        className="text-ax-muted hover:text-ax-fg"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}

        {appIds.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 px-3 pt-2.5">
            {appIds.map((id) => {
              const app = apps.find((candidate) => candidate.id === id);
              if (!app) return null;
              return (
                <Badge key={id} variant="accent" className="gap-1 py-1">
                  {app.name}
                  <button
                    type="button"
                    aria-label={`Turn off ${app.name}`}
                    onClick={() => toggleApp(id, false)}
                    className="rounded-full p-0.5 hover:bg-ax-surface-hover"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              );
            })}
          </div>
        ) : null}

        {toolIds.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 px-3 pt-2.5">
            {toolIds.map((id) => {
              const tool = availableTools.find((candidate) => candidate.id === id);
              if (!tool) return null;
              return (
                <Badge key={id} variant="outline" className="gap-1 py-1">
                  {tool.name}
                  <button
                    type="button"
                    aria-label={`Turn off ${tool.name}`}
                    onClick={() => toggleTool(id, false)}
                    className="rounded-full p-0.5 hover:bg-ax-surface-hover"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              );
            })}
          </div>
        ) : null}

        <div className="flex items-end gap-1 px-2 pb-2 pt-2">
          {showTools ? (
            <PlusMenu
              tools={availableTools}
              selectedToolIds={toolIds}
              onToggleTool={toggleTool}
              onPickFiles={() => fileInputRef.current?.click()}
              apps={apps}
              selectedAppIds={appIds}
              onToggleApp={toggleApp}
              disabled={disabled}
            />
          ) : (
            <IconButton
              label="Attach files"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full border border-ax-border"
            >
              <Paperclip className="size-4" />
            </IconButton>
          )}

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={accept}
            aria-label="Attach files"
            className="sr-only"
            onChange={(event) => {
              void uploadFiles([...(event.target.files ?? [])]);
              event.target.value = "";
            }}
            tabIndex={-1}
          />

          <label className="min-w-0 flex-1">
            <span className="sr-only">{ariaLabel}</span>
            <textarea
              ref={textareaRef}
              value={text}
              rows={1}
              disabled={disabled}
              maxLength={maxLength}
              placeholder={listening ? "Listening…" : placeholder}
              onChange={(event) => {
                setText(event.target.value);
                resize();
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  submit();
                }
              }}
              onPaste={(event) => {
                const pasted = [...event.clipboardData.files];
                if (pasted.length) {
                  event.preventDefault();
                  void uploadFiles(pasted);
                }
              }}
              className="block max-h-[208px] min-h-[32px] w-full resize-none bg-transparent px-0.5 py-1.5 text-ax-lg leading-5 text-ax-fg placeholder:text-ax-muted focus:outline-none disabled:cursor-not-allowed"
              aria-label={ariaLabel}
            />
          </label>

          {leading}

          <div className="ms-auto flex shrink-0 items-center gap-1 pb-0.5">
            {trailing}
            {showDictation ? (
              <SimpleTooltip label={dictation ? "Stop dictation" : "Dictate"}>
                <IconButton
                  label={dictation ? "Stop dictation" : "Dictate"}
                  size="sm"
                  disabled={disabled}
                  aria-pressed={listening}
                  className={cn("rounded-full", listening && "bg-ax-danger/15 text-ax-danger")}
                  onClick={() => {
                    if (!dictation) {
                      toast({
                        title: "Dictation is not configured",
                        description: "Provide an STTProvider to enable speech input.",
                        variant: "error",
                      });
                      return;
                    }
                    if (!experience) {
                      toast({
                        title: "Dictation requires an ExperienceProvider",
                        variant: "error",
                      });
                      return;
                    }
                    if (listening) experience.voice.stopDictation();
                    else
                      void experience.voice.startDictation(dictationLanguage ?? settings.language);
                  }}
                >
                  <Mic className="size-4" />
                </IconButton>
              </SimpleTooltip>
            ) : null}
            {showVoiceMode ? (
              <SimpleTooltip label="Voice mode">
                <IconButton
                  label="Voice mode"
                  size="sm"
                  disabled={disabled}
                  className="rounded-full"
                  onClick={() => {
                    if (voice.available.realtime) onVoiceMode?.();
                    else {
                      onVoiceMode?.();
                      if (!voice.available.realtime) {
                        toast({
                          title: "Realtime voice is not configured",
                          description:
                            "Provide a RealtimeVoiceProvider to start a spoken conversation.",
                          variant: "error",
                        });
                      }
                    }
                  }}
                >
                  <AudioLines className="size-4" />
                </IconButton>
              </SimpleTooltip>
            ) : null}

            <button
              type="button"
              onClick={submit}
              disabled={!streaming && !canSend}
              aria-label={streaming ? "Stop generating" : "Send message"}
              className={cn(
                "flex size-8 items-center justify-center rounded-full transition-colors",
                streaming
                  ? "bg-ax-accent text-ax-accent-fg"
                  : canSend
                    ? "bg-ax-accent text-ax-accent-fg hover:bg-ax-accent-hover"
                    : "bg-ax-surface-active text-ax-subtle",
              )}
            >
              {streaming ? (
                <Square className="size-3 fill-current" />
              ) : (
                <ArrowUp className="size-4" />
              )}
            </button>
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-[11px] text-ax-subtle">
        AI can make mistakes. Check important information.
      </p>
    </div>
  );
}
