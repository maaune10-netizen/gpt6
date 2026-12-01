import * as React from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { X } from "lucide-react";
import { cn } from "./utils";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "success" | "error";
  action?: { label: string; onClick: () => void };
  duration?: number;
}

interface ToastContextValue {
  toast: (message: Omit<ToastMessage, "id">) => void;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const NOOP_TOAST: ToastContextValue = {
  toast: () => {},
  dismiss: () => {},
};

/**
 * Returns the nearest toast context, or a no-op one so components remain
 * usable standalone (and safe across duplicated package instances).
 */
export function useToast(): ToastContextValue {
  return React.useContext(ToastContext) ?? NOOP_TOAST;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = React.useState<ToastMessage[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setMessages((prev) => prev.filter((message) => message.id !== id));
  }, []);

  const toast = React.useCallback((message: Omit<ToastMessage, "id">) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setMessages((prev) => [...prev.slice(-3), { ...message, id }]);
  }, []);

  const value = React.useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      <ToastPrimitive.Provider swipeDirection="right" duration={5000}>
        {children}
        {messages.map((message) => (
          <ToastPrimitive.Root
            key={message.id}
            open
            onOpenChange={(open) => {
              if (!open) dismiss(message.id);
            }}
            duration={message.duration}
            className={cn(
              "flex items-start gap-3 rounded-xl border border-ax-border bg-ax-bg-elevated p-3 text-ax-fg shadow-popover data-[state=open]:animate-ax-slide-up",
              message.variant === "error" && "border-ax-danger/40",
              message.variant === "success" && "border-ax-success/40",
            )}
          >
            <div className="flex-1">
              <ToastPrimitive.Title className="text-ax-base font-medium">
                {message.title}
              </ToastPrimitive.Title>
              {message.description ? (
                <ToastPrimitive.Description className="mt-0.5 text-ax-sm text-ax-muted">
                  {message.description}
                </ToastPrimitive.Description>
              ) : null}
              {message.action ? (
                <ToastPrimitive.Action asChild altText={message.action.label}>
                  <button
                    type="button"
                    onClick={message.action.onClick}
                    className="mt-2 text-ax-sm font-medium text-ax-link hover:underline"
                  >
                    {message.action.label}
                  </button>
                </ToastPrimitive.Action>
              ) : null}
            </div>
            <ToastPrimitive.Close
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-ax-muted hover:bg-ax-surface-hover"
            >
              <X className="size-4" />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed bottom-4 right-4 z-[var(--ax-z-toast)] flex max-h-screen w-[min(92vw,380px)] flex-col gap-2 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}
