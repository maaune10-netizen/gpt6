import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Custom font sizes must be registered as `font-size`, otherwise
 * tailwind-merge treats `text-ax-base` as a color and drops the variant's
 * `text-ax-accent-fg` — which was exactly the primary/danger contrast bug.
 */
const merge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "ax-xs",
            "ax-sm",
            "ax-base",
            "ax-md",
            "ax-lg",
            "ax-xl",
            "ax-2xl",
            "ax-3xl",
            "ax-4xl",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return merge(clsx(inputs));
}
