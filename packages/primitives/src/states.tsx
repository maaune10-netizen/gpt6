import * as React from "react";
import { AlertCircle, FileText, Image as ImageIcon, Search, X, RotateCcw } from "lucide-react";
import { cn } from "./utils";
import { Button, IconButton } from "./button";
import { Spinner } from "./display";

export const SearchInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & {
    onClear?: () => void;
    containerClassName?: string;
  }
>(function SearchInput({ className, containerClassName, onClear, value, ...props }, ref) {
  return (
    <div className={cn("relative flex items-center", containerClassName)}>
      <Search className="pointer-events-none absolute left-3 size-4 text-ax-muted" aria-hidden />
      <input
        ref={ref}
        type="search"
        value={value}
        className={cn(
          "h-10 w-full rounded-lg border border-ax-border bg-ax-bg pl-9 pr-8 text-ax-base text-ax-fg placeholder:text-ax-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus [&::-webkit-search-cancel-button]:hidden",
          className,
        )}
        {...props}
      />
      {value ? (
        <IconButton
          size="sm"
          label="Clear search"
          className="absolute right-1"
          onClick={onClear}
          type="button"
        >
          <X />
        </IconButton>
      ) : null}
    </div>
  );
});

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? <div className="mb-1 text-ax-muted [&_svg]:size-8">{icon}</div> : null}
      <p className="text-ax-md font-medium text-ax-fg">{title}</p>
      {description ? <p className="max-w-sm text-ax-sm text-ax-muted">{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  onRetry,
  retryLabel = "Try again",
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-2 rounded-xl border border-ax-danger/30 bg-ax-danger/5 p-4",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-ax-danger-soft-fg">
        <AlertCircle className="size-4" />
        <p className="text-ax-base font-medium">{title}</p>
      </div>
      {description ? <p className="text-ax-sm text-ax-muted">{description}</p> : null}
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-1">
          <RotateCcw /> {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function FileCard({
  name,
  mimeType,
  size,
  url,
  removing,
  onRemove,
  className,
}: {
  name: string;
  mimeType: string;
  size: number;
  url?: string;
  removing?: boolean;
  onRemove?: () => void;
  className?: string;
}) {
  const isImage = mimeType.startsWith("image/");
  return (
    <div
      className={cn(
        "group flex max-w-[240px] items-center gap-2 rounded-xl border border-ax-border bg-ax-bg p-2",
        className,
      )}
    >
      <div className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-ax-surface">
        {isImage && url ? (
          <img src={url} alt="" className="size-full object-cover" />
        ) : (
          <FileText className="size-4 text-ax-muted" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-ax-sm font-medium" title={name}>
          {name}
        </p>
        <p className="text-[11px] text-ax-muted">{formatBytes(size)}</p>
      </div>
      {removing ? <Spinner className="mr-1 size-3.5 text-ax-muted" /> : null}
      {onRemove ? (
        <IconButton size="sm" label={`Remove ${name}`} onClick={onRemove}>
          <X className="size-3.5" />
        </IconButton>
      ) : null}
    </div>
  );
}

export function ImageCard({
  src,
  alt,
  caption,
  onClick,
  className,
}: {
  src: string;
  alt: string;
  caption?: string;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "group overflow-hidden rounded-xl border border-ax-border bg-ax-surface",
        className,
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus"
        aria-label={alt}
      >
        <img
          src={src}
          alt={alt}
          className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          loading="lazy"
        />
      </button>
      {caption ? (
        <figcaption className="border-t border-ax-border px-3 py-2 text-ax-sm text-ax-muted">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

export { ImageIcon };
