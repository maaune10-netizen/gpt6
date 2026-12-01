import type { Conversation, Message } from "../types";
import type { SearchHit, SearchProvider, SearchQuery } from "../providers";

const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "but",
  "if",
  "then",
  "of",
  "to",
  "in",
  "on",
  "for",
  "with",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "it",
  "this",
  "that",
  "as",
  "at",
  "by",
  "from",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function snippetAround(text: string, terms: string[], radius = 80): string {
  if (!text) return "";
  const lower = text.toLowerCase();
  let index = -1;
  for (const term of terms) {
    const found = lower.indexOf(term);
    if (found !== -1 && (index === -1 || found < index)) index = found;
  }
  if (index === -1) return text.slice(0, radius * 2).trim();
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + radius);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

function scoreMessage(message: Message, terms: string[]): number {
  const haystack = message.content.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (!haystack.includes(term)) continue;
    const occurrences = haystack.split(term).length - 1;
    score += Math.min(occurrences, 6);
    if (message.role === "user") score += 1;
  }
  return score;
}

/** Local, dependency-free full-text search over conversations. */
export class LocalSearchProvider implements SearchProvider {
  readonly id = "local-search";

  constructor(private readonly getConversations: () => Conversation[]) {}

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const terms = tokenize(query.text);
    if (terms.length === 0) return [];
    const limit = query.limit ?? 20;
    const hits: SearchHit[] = [];

    for (const conversation of this.getConversations()) {
      if (conversation.temporary) continue;
      if (!query.includeArchived && conversation.archived) continue;
      if (query.projectId && conversation.projectId !== query.projectId) continue;

      const titleScore = terms.reduce(
        (total, term) => total + (conversation.title.toLowerCase().includes(term) ? 4 : 0),
        0,
      );
      let messageScore = 0;
      let bestMessage: Message | undefined;
      for (const message of conversation.messages) {
        if (message.role === "system" || message.role === "tool") continue;
        const score = scoreMessage(message, terms);
        if (score > messageScore) {
          messageScore = score;
          bestMessage = message;
        }
      }

      const score = titleScore + messageScore;
      if (score <= 0) continue;
      hits.push({
        conversationId: conversation.id,
        title: conversation.title,
        snippet: snippetAround(bestMessage?.content ?? "", terms),
        score,
        updatedAt: conversation.updatedAt,
        projectId: conversation.projectId,
      });
    }

    return hits
      .sort((a, b) => b.score - a.score || b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, limit);
  }
}
