"use client";

import * as React from "react";
import { AudioLines, Mic, MicOff, PhoneOff, Square } from "lucide-react";
import { Button } from "@ai-experience/primitives/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ai-experience/primitives/dialog";
import { cn } from "@ai-experience/primitives/utils";
import { useEngineState, useExperience } from "../hooks";

export interface VoicePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STATE_LABEL: Record<string, string> = {
  idle: "Tap to start",
  connecting: "Connecting…",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
  interrupted: "Interrupted",
  error: "Something went wrong",
};

export function VoicePanel({ open, onOpenChange }: VoicePanelProps) {
  const experience = useExperience();
  const voice = useEngineState(experience.voice);
  const [started, setStarted] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      if (started) experience.voice.reset();
      setStarted(false);
      return;
    }
    if (voice.available.realtime) {
      void experience.voice.startRealtime();
      setStarted(true);
    }
  }, [open, experience, started, voice.available.realtime]);

  const orbState = voice.status === "error" ? "error" : voice.status;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" className="max-w-md text-center" showClose={false}>
        <DialogTitle className="sr-only">Voice mode</DialogTitle>
        <DialogDescription className="sr-only">
          Spoken conversation with the assistant
        </DialogDescription>
        <div className="flex flex-col items-center gap-4 py-4">
          <div
            className={cn(
              "relative flex size-36 items-center justify-center rounded-full",
              orbState !== "idle" && "animate-ax-pulse-ring",
            )}
          >
            <span
              className={cn(
                "absolute inset-0 rounded-full opacity-20",
                orbState === "listening"
                  ? "bg-ax-success"
                  : orbState === "speaking"
                    ? "bg-ax-link"
                    : "bg-ax-accent",
              )}
            />
            <span
              className={cn(
                "relative flex size-24 items-center justify-center rounded-full text-ax-accent-fg",
                orbState === "listening"
                  ? "bg-ax-success"
                  : orbState === "speaking"
                    ? "bg-ax-link"
                    : "bg-ax-accent",
              )}
            >
              <AudioLines
                className={cn(
                  "size-8",
                  (orbState === "listening" || orbState === "speaking") && "animate-pulse",
                )}
              />
            </span>
          </div>
          <div>
            <p className="text-ax-xl font-semibold">{STATE_LABEL[orbState] ?? voice.status}</p>
            <p className="mt-1 text-ax-sm text-ax-muted">
              {voice.available.realtime
                ? "Speak naturally. You can interrupt at any time."
                : "Realtime voice is not configured for this deployment."}
            </p>
            {voice.error ? <p className="mt-2 text-ax-sm text-ax-danger">{voice.error}</p> : null}
          </div>

          {voice.transcript || voice.interim ? (
            <div className="max-h-32 w-full overflow-y-auto rounded-xl border border-ax-border bg-ax-surface p-2.5 text-start text-ax-sm">
              {voice.transcript}
              {voice.interim ? <span className="text-ax-muted"> {voice.interim}</span> : null}
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="icon"
              aria-label={voice.muted ? "Unmute" : "Mute"}
              onClick={() => experience.voice.toggleMute()}
            >
              {voice.muted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Interrupt"
              onClick={() => experience.voice.interrupt()}
              disabled={voice.status !== "speaking"}
            >
              <Square className="size-4" />
            </Button>
            <Button
              variant="danger"
              size="icon"
              aria-label="End voice mode"
              onClick={() => {
                experience.voice.stop();
                onOpenChange(false);
              }}
            >
              <PhoneOff className="size-4" />
            </Button>
            {!voice.available.realtime ? (
              <Button
                variant="secondary"
                onClick={() => {
                  if (voice.status === "listening") experience.voice.stopDictation();
                  else void experience.voice.startDictation();
                }}
              >
                <Mic className="size-4" />{" "}
                {voice.status === "listening" ? "Stop dictation" : "Dictate"}
              </Button>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
