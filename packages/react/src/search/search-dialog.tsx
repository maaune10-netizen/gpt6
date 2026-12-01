"use client";

import * as React from "react";
import { CornerDownLeft, MessageSquare, Search, X } from "lucide-react";
import type { SearchHit } from "@ai-experience/core";
import { Badge } from "@ai-experience/primitives/display";
import { Dialog, DialogContent, DialogTitle } from "@ai-experience/primitives/dialog";
import { IconButton } from "@ai-experience/primitives/button";
import { cn } from "@ai-experience/primitives/utils";
import { useEngineState, useExperience } from "../hooks";
import { useExperienceUi } from "../provider";
import { routes } from "../routes";

export interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const experience = useExperience();
  const chat = useEngineState(experience.chat);
  const { navigate } = useExperienceUi();
  const [query, setQuery] = React.useState("");
  const [hits, setHits] = React.useState<SearchHit[]>([]);
  const [active, setActive] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      setHits([]);
      setActive(0);
    } else {
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    if (!query.trim()) {
      setHits([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await experience.search.search({ text: query, limit: 20 });
        setHits(results);
        setActive(0);
      } finally {
        setLoading(false);
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [query, open, experience]);

  const openHit = (hit: SearchHit) => {
    experience.chat.selectConversation(hit.conversationId);
    navigate(routes.chat(hit.conversationId));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" className="top-[20%] translate-y-0 p-0" showClose={false}>
        <DialogTitle className="sr-only">Search chats</DialogTitle>
        <div className="flex items-center gap-2 border-b border-ax-border px-3">
          <Search className="size-4 text-ax-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((index) => Math.min(index + 1, Math.max(0, hits.length - 1)));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((index) => Math.max(0, index - 1));
              } else if (event.key === "Enter" && hits[active]) {
                event.preventDefault();
                openHit(hits[active]!);
              }
            }}
            placeholder="Search chats by title or content"
            aria-label="Search chats"
            className="h-12 min-w-0 flex-1 bg-transparent text-ax-lg placeholder:text-ax-muted focus:outline-none"
          />
          {query ? (
            <IconButton label="Clear search" size="sm" onClick={() => setQuery("")}>
              <X className="size-3.5" />
            </IconButton>
          ) : (
            <kbd className="rounded border border-ax-border px-1.5 py-0.5 font-mono text-[11px] text-ax-subtle">
              Esc
            </kbd>
          )}
        </div>

        <div className="max-h-[52vh] overflow-y-auto p-2">
          {!query ? (
            <div className="px-2 py-6 text-center text-ax-sm text-ax-muted">
              Search across {chat.order.length} chats. Results appear as you type.
            </div>
          ) : loading ? (
            <div className="px-2 py-6 text-center text-ax-sm text-ax-muted">Searching…</div>
          ) : hits.length === 0 ? (
            <div className="px-2 py-6 text-center text-ax-sm text-ax-muted">
              No results for “{query}”
            </div>
          ) : (
            <ul role="listbox" aria-label="Search results">
              {hits.map((hit, index) => (
                <li key={hit.conversationId}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === active}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => openHit(hit)}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-lg px-2 py-2 text-start",
                      index === active && "bg-ax-surface-hover",
                    )}
                  >
                    <MessageSquare className="mt-0.5 size-4 shrink-0 text-ax-muted" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-ax-base font-medium">{hit.title}</span>
                        {hit.projectId ? <Badge variant="outline">project</Badge> : null}
                      </span>
                      {hit.snippet ? (
                        <span className="mt-0.5 line-clamp-2 block text-[12px] text-ax-muted">
                          {hit.snippet}
                        </span>
                      ) : null}
                    </span>
                    {index === active ? (
                      <CornerDownLeft className="mt-1 size-3.5 text-ax-subtle" />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
