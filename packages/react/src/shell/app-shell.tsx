"use client";

import * as React from "react";
import { useEngineState, useExperience, useHotkey } from "../hooks";
import { useExperienceUi } from "../provider";
import { parsePath } from "../routes";
import { ChatSidebar } from "./sidebar";
import { ChatView } from "../chat/chat-view";
import { SharedView } from "../chat/shared-view";
import { ArchivedPage } from "../chat/archived-page";
import { ImagesPage } from "../images/images-page";
import { AppsPage } from "../apps/apps-page";
import { ProjectsPage } from "../projects/projects-page";
import { ProjectView } from "../projects/project-view";
import { SettingsPage } from "../settings/settings-page";
import { SearchDialog } from "../search/search-dialog";
import { VoicePanel } from "../voice/voice-panel";
import { IconButton } from "@ai-experience/primitives/button";
import { Sheet } from "@ai-experience/primitives/dialog";
import { X } from "lucide-react";

export interface AppShellProps {
  className?: string;
}

/** Layout + routing shell shared by the demo, the docs playground and consumers. */
export function AppShell({ className }: AppShellProps) {
  const experience = useExperience();
  const { path, features, sidebarOpen, setSidebarOpen } = useExperienceUi();
  const route = React.useMemo(() => parsePath(path), [path]);
  const chat = useEngineState(experience.chat);
  const [mobileNav, setMobileNav] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [voiceOpen, setVoiceOpen] = React.useState(false);

  useHotkey("k", () => setSearchOpen(true), { meta: true, allowInInput: true });
  useHotkey("b", () => setSidebarOpen(!sidebarOpen), { meta: true, allowInInput: true });
  useHotkey(
    "Escape",
    () => {
      if (chat.activeId) experience.chat.stop(chat.activeId);
    },
    { allowInInput: true },
  );

  const page = (() => {
    switch (route.name) {
      case "images":
        return features.images ? (
          <ImagesPage />
        ) : (
          <ChatView onOpenSidebar={() => setMobileNav(true)} />
        );
      case "apps":
        return features.apps ? <AppsPage /> : <ChatView onOpenSidebar={() => setMobileNav(true)} />;
      case "projects":
        return features.projects ? (
          <ProjectsPage />
        ) : (
          <ChatView onOpenSidebar={() => setMobileNav(true)} />
        );
      case "project":
        return features.projects ? (
          <ProjectView projectId={route.projectId} />
        ) : (
          <ChatView onOpenSidebar={() => setMobileNav(true)} />
        );
      case "settings":
        return features.settings ? (
          <SettingsPage section={route.section} />
        ) : (
          <ChatView onOpenSidebar={() => setMobileNav(true)} />
        );
      case "shared":
        return <SharedView token={route.token} />;
      case "archived":
        return <ArchivedPage />;
      default:
        return (
          <ChatView
            conversationId={route.name === "chat" ? route.conversationId : undefined}
            onOpenSidebar={() => setMobileNav(true)}
            onVoiceMode={() => setVoiceOpen(true)}
          />
        );
    }
  })();

  return (
    <div className={(className ?? "") + " flex h-dvh w-full overflow-hidden bg-ax-bg text-ax-fg"}>
      {features.sidebar && sidebarOpen ? (
        <div className="hidden md:block">
          <ChatSidebar />
        </div>
      ) : null}

      {features.sidebar ? (
        <Sheet
          open={mobileNav}
          onOpenChange={setMobileNav}
          side="left"
          title="Navigation"
          className="p-0 md:hidden"
        >
          <div className="absolute end-2 top-2 z-10">
            <IconButton label="Close navigation" size="sm" onClick={() => setMobileNav(false)}>
              <X />
            </IconButton>
          </div>
          <ChatSidebar
            forceVisible
            onNavigate={() => setMobileNav(false)}
            className="w-full border-e-0"
          />
        </Sheet>
      ) : null}

      <main className="flex min-w-0 flex-1 flex-col">{page}</main>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <VoicePanel open={voiceOpen} onOpenChange={setVoiceOpen} />
    </div>
  );
}
