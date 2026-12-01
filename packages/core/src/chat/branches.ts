import type { Conversation, Message } from "../types";

/**
 * Messages form a tree via `parentId`. The visible transcript is the path
 * from a root message down to `activeLeafId`.
 */

export function indexMessages(messages: Message[]): Map<string, Message> {
  return new Map(messages.map((message) => [message.id, message]));
}

export function messagePath(messages: Message[], leafId?: string | null): Message[] {
  if (messages.length === 0) return [];
  const byId = indexMessages(messages);
  let cursor = leafId ? byId.get(leafId) : messages[messages.length - 1];
  if (!cursor) cursor = messages[messages.length - 1];

  const path: Message[] = [];
  const seen = new Set<string>();
  while (cursor && !seen.has(cursor.id)) {
    seen.add(cursor.id);
    path.push(cursor);
    cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
  }
  return path.reverse();
}

export function childrenOf(messages: Message[], parentId: string | null): Message[] {
  return messages.filter((message) => message.parentId === parentId);
}

/** All siblings of a message, including itself, ordered deterministically. */
export function siblingsOf(messages: Message[], id: string): Message[] {
  const target = messages.find((message) => message.id === id);
  if (!target) return [];
  return messages
    .filter(
      (message) =>
        message.parentId === target.parentId && message.conversationId === target.conversationId,
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export interface BranchInfo {
  index: number;
  total: number;
  siblings: Message[];
}

export function branchInfo(messages: Message[], id: string): BranchInfo {
  const siblings = siblingsOf(messages, id);
  const index = siblings.findIndex((message) => message.id === id);
  return { index: index === -1 ? 0 : index, total: siblings.length, siblings };
}

/** Deepest descendant of a message, whose id becomes the active leaf. */
export function deepestLeaf(messages: Message[], id: string): string {
  const byParent = new Map<string | null, Message[]>();
  for (const message of messages) {
    const list = byParent.get(message.parentId) ?? [];
    list.push(message);
    byParent.set(message.parentId, list);
  }
  let cursor = id;
  let guard = 0;
  for (;;) {
    const kids = byParent.get(cursor) ?? [];
    const last = kids[kids.length - 1];
    if (!last || guard > 10_000) return cursor;
    cursor = last.id;
    guard += 1;
  }
}

export function visibleMessages(conversation: Conversation): Message[] {
  return messagePath(conversation.messages, conversation.activeLeafId);
}
