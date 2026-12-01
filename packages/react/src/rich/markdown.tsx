"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import { cn } from "@ai-experience/primitives/utils";
import { CodeBlock } from "./code-block";

export interface MarkdownProps {
  content: string;
  className?: string;
  streaming?: boolean;
}

function reactText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(reactText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node))
    return reactText(node.props.children);
  return "";
}

/** Renders sanitized markdown (no raw HTML) with code, tables, math and GFM. */
export function Markdown({ content, className, streaming }: MarkdownProps) {
  return (
    <div
      className={cn(
        "ax-prose text-ax-lg leading-7 text-ax-fg",
        streaming && "ax-streaming",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, [rehypeHighlight, { detect: true, ignoreMissing: true }]]}
        components={{
          a: ({ href, children, ...props }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ax-link underline decoration-ax-link/40 underline-offset-2 hover:decoration-ax-link"
              {...props}
            >
              {children}
            </a>
          ),
          pre: ({ children }) => {
            const child = React.isValidElement<{ className?: string; children?: React.ReactNode }>(
              children,
            )
              ? children
              : null;
            const className = child?.props.className ?? "";
            const language = /language-([\w+-]+)/.exec(className)?.[1];
            const raw = reactText(child?.props.children).replace(/\n$/, "");
            return <CodeBlock code={raw} language={language} html={raw ? undefined : undefined} />;
          },
          code: ({ className, children, ...props }) => {
            const isBlock = className?.includes("language-") || String(children).includes("\n");
            if (isBlock) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <code
                className="rounded-md bg-ax-surface-hover px-1.5 py-0.5 font-mono text-[0.9em]"
                {...props}
              >
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="ax-scrollbar my-4 overflow-x-auto rounded-xl border border-ax-border">
              <table className="w-full border-collapse text-ax-base">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-ax-border bg-ax-surface px-3 py-2 text-start text-ax-sm font-semibold">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-ax-border px-3 py-2 align-top">{children}</td>
          ),
          img: ({ src, alt }) =>
            typeof src === "string" ? (
              <img
                src={src}
                alt={alt ?? ""}
                loading="lazy"
                className="my-3 max-w-full rounded-xl border border-ax-border"
              />
            ) : null,
          input: ({ type, checked, ...props }) =>
            type === "checkbox" ? (
              <input
                type="checkbox"
                checked={checked}
                readOnly
                className="me-1.5 align-middle accent-ax-accent"
                {...props}
              />
            ) : (
              <input type={type} {...props} />
            ),
          hr: () => <hr className="my-6 border-ax-border" />,
        }}
      >
        {content}
      </ReactMarkdown>
      {streaming ? <span className="ax-caret" aria-hidden /> : null}
    </div>
  );
}
