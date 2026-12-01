import type { Conversation, MenuItem, Project } from "@ai-experience/core";

export interface ConversationMenuActions {
  onRename: () => void;
  onShare?: () => void;
  onPin: () => void;
  onArchive: () => void;
  onDelete: () => void;
  onMoveToProject: (projectId: string) => void;
  onStartTemporaryChat?: () => void;
  projects?: Project[];
}

export function conversationMenuItems(
  conversation: Conversation,
  actions: ConversationMenuActions,
): MenuItem[] {
  const items: MenuItem[] = [
    { id: "rename", label: "Rename", icon: "pencil", onSelect: actions.onRename },
  ];

  if (!conversation.temporary) {
    if (actions.onShare) {
      items.push({
        id: "share",
        label: conversation.shared ? "Copy share link" : "Share",
        icon: "share",
        onSelect: actions.onShare,
      });
    }
    items.push(
      {
        id: "pin",
        label: conversation.pinned ? "Unpin" : "Pin",
        icon: conversation.pinned ? "pin-off" : "pin",
        onSelect: actions.onPin,
      },
      {
        id: "archive",
        label: conversation.archived ? "Unarchive" : "Archive",
        icon: "archive",
        onSelect: actions.onArchive,
      },
    );
  }

  if (!conversation.temporary && actions.projects?.length) {
    items.push({
      id: "move",
      label: "Move to project",
      icon: "folder-input",
      submenu: actions.projects.map((project) => ({
        id: `move-${project.id}`,
        label: project.name,
        checked: conversation.projectId === project.id,
        onSelect: () => actions.onMoveToProject(project.id),
      })),
    });
  }
  if (!conversation.temporary && conversation.projectId) {
    items.push({
      id: "remove-project",
      label: "Remove from project",
      icon: "folder-minus",
      onSelect: () => actions.onMoveToProject(""),
    });
  }

  items.push({
    id: "delete",
    label: "Delete",
    icon: "trash",
    variant: "danger",
    separatorBefore: true,
    onSelect: actions.onDelete,
  });

  return items;
}

export interface ProjectMenuActions {
  onRename: () => void;
  onShare?: () => void;
  onArchive?: () => void;
  onDelete: () => void;
  onOpen: () => void;
}

export function projectMenuItems(project: Project, actions: ProjectMenuActions): MenuItem[] {
  return [
    { id: "open", label: "Open project", icon: "arrow-up-right", onSelect: actions.onOpen },
    { id: "rename", label: "Rename", icon: "pencil", onSelect: actions.onRename },
    ...(actions.onShare
      ? [{ id: "share", label: "Share", icon: "share", onSelect: actions.onShare }]
      : []),
    ...(actions.onArchive
      ? [
          {
            id: "archive",
            label: project.archived ? "Unarchive" : "Archive",
            icon: "archive",
            onSelect: actions.onArchive,
          },
        ]
      : []),
    {
      id: "delete",
      label: "Delete",
      icon: "trash",
      variant: "danger" as const,
      separatorBefore: true,
      onSelect: actions.onDelete,
    },
  ];
}

export interface MessageMenuActions {
  onCopy: () => void;
  onRegenerate?: () => void;
  onEdit?: () => void;
  onFeedback?: (value: "up" | "down" | null) => void;
  onReadAloud?: () => void;
  onShare?: () => void;
  onReport?: () => void;
  feedback?: "up" | "down" | null;
}

export function messageMenuItems(actions: MessageMenuActions): MenuItem[] {
  return [
    { id: "copy", label: "Copy", icon: "copy", shortcut: "⌘C", onSelect: actions.onCopy },
    ...(actions.onEdit
      ? [{ id: "edit", label: "Edit message", icon: "pencil", onSelect: actions.onEdit }]
      : []),
    ...(actions.onRegenerate
      ? [{ id: "regenerate", label: "Regenerate", icon: "refresh", onSelect: actions.onRegenerate }]
      : []),
    ...(actions.onReadAloud
      ? [{ id: "read", label: "Read aloud", icon: "volume", onSelect: actions.onReadAloud }]
      : []),
    ...(actions.onShare
      ? [{ id: "share", label: "Share", icon: "share", onSelect: actions.onShare }]
      : []),
    ...(actions.onFeedback
      ? [
          {
            id: "good",
            label: "Good response",
            icon: "thumbs-up",
            checked: actions.feedback === "up",
            separatorBefore: true,
            onSelect: () => actions.onFeedback?.("up"),
          },
          {
            id: "bad",
            label: "Bad response",
            icon: "thumbs-down",
            checked: actions.feedback === "down",
            onSelect: () => actions.onFeedback?.("down"),
          },
        ]
      : []),
    ...(actions.onReport
      ? [
          {
            id: "report",
            label: "Report",
            icon: "flag",
            separatorBefore: true,
            onSelect: actions.onReport,
          },
        ]
      : []),
  ];
}
