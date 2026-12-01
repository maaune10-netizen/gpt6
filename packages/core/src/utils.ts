let counter = 0;

/** Stable-enough unique id that works in every runtime (browser, node, worker). */
export function createId(prefix = "id"): string {
  counter = (counter + 1) % 1_000_000;
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${random}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** Derives a conversation title from the first user message. */
export function deriveTitle(text: string, max = 48): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "New chat";
  const sentence = cleaned.split(/(?<=[.!?])\s/)[0] ?? cleaned;
  return truncate(sentence, max);
}

export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  wait: number,
): ((...args: Args) => void) & { flush: () => void; cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Args | undefined;

  const wrapped = (...args: Args) => {
    pending = args;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      const argsToUse = pending;
      pending = undefined;
      if (argsToUse) fn(...argsToUse);
    }, wait);
  };
  wrapped.flush = () => {
    if (timer) clearTimeout(timer);
    timer = undefined;
    const argsToUse = pending;
    pending = undefined;
    if (argsToUse) fn(...argsToUse);
  };
  wrapped.cancel = () => {
    if (timer) clearTimeout(timer);
    timer = undefined;
    pending = undefined;
  };
  return wrapped;
}
