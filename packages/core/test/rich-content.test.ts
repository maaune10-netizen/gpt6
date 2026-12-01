import { describe, expect, it } from "vitest";
import { parseRichContent, richBlockSchema, isRichBlock } from "../src/rich/schema";

describe("rich content protocol", () => {
  it("parses valid blocks and rejects unknown types", () => {
    const result = parseRichContent([
      { type: "markdown", markdown: "hi" },
      { type: "table", columns: [{ key: "a", label: "A" }], rows: [{ a: 1 }] },
      { type: "unknown", payload: "<script>" },
    ]);
    expect(result.blocks).toHaveLength(2);
    expect(result.invalid).toHaveLength(1);
  });

  it("supports recursive collapsible blocks", () => {
    const block = {
      type: "collapsible",
      title: "More",
      blocks: [{ type: "markdown", markdown: "nested" }],
    };
    expect(richBlockSchema.safeParse(block).success).toBe(true);
    expect(isRichBlock(block)).toBe(true);
  });

  it("rejects malformed data", () => {
    expect(isRichBlock({ type: "chart", kind: "radar", series: [] })).toBe(false);
    expect(isRichBlock("markdown")).toBe(false);
  });
});
