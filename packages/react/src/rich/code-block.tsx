"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@ai-experience/primitives/utils";
import { useToast } from "@ai-experience/primitives/toast";

export interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  className?: string;
  /** Highlighted HTML produced by rehype-highlight. */
  html?: string;
}

export function CodeBlock({ code, language, filename, className, html }: CodeBlockProps) {
  const [copied, setCopied] = React.useState(false);
  const { toast } = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast({ title: "Could not copy code", variant: "error" });
    }
  };

  return (
    <div
      className={cn(
        "ax-code group/code my-4 overflow-hidden rounded-xl border border-ax-border bg-[#0d0d0d]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wide text-white/50">
          {filename ?? language ?? "code"}
        </span>
        <button
          type="button"
          onClick={() => void copy()}
          className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Copy code"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="ax-scrollbar overflow-x-auto p-3.5 text-[13px] leading-6 text-white/90">
        {html ? (
          <code
            className={cn("hljs", language && `language-${language}`)}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <code className={cn("font-mono", language && `language-${language}`)}>{code}</code>
        )}
      </pre>
    </div>
  );
}
