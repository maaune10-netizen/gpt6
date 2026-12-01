"use client";

import * as React from "react";
import { useSyncExternalStore } from "react";
import type { Experience, Registry } from "@ai-experience/core";

export type EngineSource<T> = {
  subscribe: (listener: (state: T) => void) => () => void;
  getState: () => T;
};

/** Subscribes a React tree to an engine without copying state. */
export function useEngineState<T>(source: EngineSource<T>): T {
  return useSyncExternalStore(source.subscribe, source.getState, source.getState);
}

export function useExperience(): Experience {
  const experience = React.useContext(ExperienceContext);
  if (!experience) throw new Error("useExperience must be used inside <ExperienceProvider>");
  return experience;
}

/** Returns the experience when inside a provider, otherwise `null`. */
export function useOptionalExperience(): Experience | null {
  return React.useContext(ExperienceContext);
}

/**
 * Subscribes to an engine if present, otherwise returns a stable fallback.
 * Keeps components usable both standalone and inside the full experience.
 */
export function useOptionalEngineState<T>(source: EngineSource<T> | undefined, fallback: T): T {
  const subscribe = React.useCallback(
    (listener: () => void) => (source ? source.subscribe(listener) : () => {}),
    [source],
  );
  const getSnapshot = React.useCallback(
    () => (source ? source.getState() : fallback),
    [source, fallback],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export const ExperienceContext = React.createContext<Experience | null>(null);

export function useRegistryItems<T extends { id: string }>(registry: Registry<T>): T[] {
  const subscribe = React.useCallback(
    (listener: () => void) => registry.subscribe(() => listener()),
    [registry],
  );
  return useSyncExternalStore(subscribe, registry.getSnapshot, registry.getSnapshot);
}

export function useLatest<T>(value: T): React.MutableRefObject<T> {
  const ref = React.useRef(value);
  React.useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref;
}

export function useMediaQuery(query: string, defaultValue = false): boolean {
  const [matches, setMatches] = React.useState(defaultValue);
  React.useEffect(() => {
    const media = window.matchMedia(query);
    setMatches(media.matches);
    const listener = (event: MediaQueryListEvent) => setMatches(event.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [query]);
  return matches;
}

interface HotkeyOptions {
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
  /** Fire even when focus is inside an input or textarea. */
  allowInInput?: boolean;
  enabled?: boolean;
}

/** Global keyboard shortcut. `key` is compared case-insensitively. */
export function useHotkey(
  key: string,
  handler: (event: KeyboardEvent) => void,
  options: HotkeyOptions = {},
): void {
  const handlerRef = useLatest(handler);
  React.useEffect(() => {
    if (options.enabled === false) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable === true;
      if (isEditable && !options.allowInInput) return;
      const meta = event.metaKey || event.ctrlKey;
      if (options.meta !== undefined && meta !== options.meta) return;
      if (options.shift !== undefined && event.shiftKey !== options.shift) return;
      if (options.alt !== undefined && event.altKey !== options.alt) return;
      if (event.key.toLowerCase() !== key.toLowerCase()) return;
      event.preventDefault();
      handlerRef.current(event);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    key,
    options.enabled,
    options.meta,
    options.shift,
    options.alt,
    options.allowInInput,
    handlerRef,
  ]);
}

export function useControllableState<T>(options: {
  value?: T;
  defaultValue: T;
  onChange?: (value: T) => void;
}): [T, (value: T) => void] {
  const { value, defaultValue, onChange } = options;
  const [internal, setInternal] = React.useState<T>(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? (value as T) : internal;
  const onChangeRef = useLatest(onChange);

  const set = React.useCallback(
    (next: T) => {
      if (!isControlled) setInternal(next);
      onChangeRef.current?.(next);
    },
    [isControlled, onChangeRef],
  );

  return [current, set];
}

/** Intersection-observer helper used for "scroll to bottom" affordances. */
export function useIsVisible<T extends Element>(
  options?: IntersectionObserverInit,
): [React.RefObject<T | null>, boolean] {
  const ref = React.useRef<T | null>(null);
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setVisible(entry.isIntersecting);
    }, options);
    observer.observe(node);
    return () => observer.disconnect();
  }, [options]);

  return [ref, visible];
}

export function composeRefs<T>(...refs: (React.Ref<T> | undefined)[]): React.RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") ref(node);
      else (ref as React.MutableRefObject<T | null>).current = node;
    }
  };
}
