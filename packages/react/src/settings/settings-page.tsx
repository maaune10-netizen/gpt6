"use client";

import * as React from "react";
import {
  Archive,
  Bell,
  ChevronRight,
  CircleUser,
  CreditCard,
  Download,
  Database,
  Eraser,
  Info,
  Keyboard,
  Languages,
  LogOut,
  Mic,
  Palette,
  Settings2,
  Shield,
  Monitor,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@ai-experience/primitives/display";
import { Button } from "@ai-experience/primitives/button";
import { Input, Label, Textarea } from "@ai-experience/primitives/input";
import { RadioGroup, RadioGroupItem, Switch } from "@ai-experience/primitives/controls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ai-experience/primitives/menu";
import { ConfirmDialog } from "@ai-experience/primitives/dialog";
import { cn } from "@ai-experience/primitives/utils";
import { useToast } from "@ai-experience/primitives/toast";
import { useEngineState, useExperience } from "../hooks";
import { useExperienceUi } from "../provider";
import { routes } from "../routes";

const SECTIONS = [
  { id: "general", label: "General", icon: Settings2 },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "personalization", label: "Personalization", icon: Sparkles },
  { id: "data", label: "Data controls", icon: Database },
  { id: "voice", label: "Voice", icon: Mic },
  { id: "security", label: "Security", icon: Shield },
  { id: "subscription", label: "Subscription", icon: CreditCard },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "account", label: "Account", icon: CircleUser },
  { id: "shortcuts", label: "Keyboard", icon: Keyboard },
  { id: "about", label: "About", icon: Info },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

export interface SettingsPageProps {
  section?: string;
}

export function SettingsPage({ section = "general" }: SettingsPageProps) {
  const experience = useExperience();
  const settings = useEngineState(experience.settings);
  const chat = useEngineState(experience.chat);
  const profile = useEngineState(experience);
  const { navigate, setTheme } = useExperienceUi();
  const { toast } = useToast();
  const [confirmDeleteAll, setConfirmDeleteAll] = React.useState(false);
  const [memoryDraft, setMemoryDraft] = React.useState("");
  const [session, setSession] = React.useState<{
    browser: string;
    language: string;
    timezone: string;
  } | null>(null);
  const active = (SECTIONS.find((item) => item.id === section)?.id ?? "general") as SectionId;

  React.useEffect(() => {
    setSession({
      browser: navigator.userAgent,
      language: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  }, []);

  const exportData = () => {
    const blob = new Blob([JSON.stringify(experience.exportData(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ai-experience-data.json";
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "Data exported", description: "ai-experience-data.json", variant: "success" });
  };

  const archived = chat.order
    .map((id) => chat.conversations[id])
    .filter((conversation) => conversation?.archived);
  const shared = chat.order
    .map((id) => chat.conversations[id])
    .filter((conversation) => conversation?.shared && !conversation.shared.revokedAt);

  return (
    <div className="ax-scrollbar h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-8 md:flex-row">
        <nav aria-label="Settings sections" className="md:w-56 md:shrink-0">
          <h1 className="mb-3 px-2 text-ax-xl font-semibold">Settings</h1>
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {SECTIONS.map(({ id, label, icon: Icon }) => (
              <li key={id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(routes.settings(id))}
                  aria-current={active === id ? "page" : undefined}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-ax-base hover:bg-ax-surface-hover",
                    active === id && "bg-ax-surface-active font-medium",
                  )}
                >
                  <Icon className="size-4 text-ax-muted" />
                  {label}
                  <ChevronRight className="ms-auto hidden size-3.5 text-ax-subtle md:block" />
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 flex-1 space-y-6">
          {active === "general" ? (
            <Section title="General" description="Language, region and defaults.">
              <Row label="Language" description="Affects direction and date formatting.">
                <Select
                  value={settings.language}
                  onValueChange={(value) => experience.settings.update({ language: value })}
                >
                  <SelectTrigger className="w-48" aria-label="Language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="ar">العربية</SelectItem>
                    <SelectItem value="fr">Français</SelectItem>
                    <SelectItem value="es">Español</SelectItem>
                  </SelectContent>
                </Select>
              </Row>
              <Row label="Default model" description="Used for new chats.">
                <Select
                  value={settings.defaultModelId ?? experience.models.list()[0]?.id ?? ""}
                  onValueChange={(value) => experience.settings.update({ defaultModelId: value })}
                >
                  <SelectTrigger className="w-56" aria-label="Default model">
                    <SelectValue placeholder="Select a model" />
                  </SelectTrigger>
                  <SelectContent>
                    {experience.models.list().map((model) => (
                      <SelectItem key={model.id} value={model.id}>
                        {model.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Row>
              <Row
                label="Archived chats"
                description="Keep the archive available in this deployment."
              >
                <Switch
                  checked={settings.archivedChatsEnabled}
                  onCheckedChange={(checked) =>
                    experience.settings.update({ archivedChatsEnabled: checked })
                  }
                  aria-label="Enable archived chats"
                />
              </Row>
            </Section>
          ) : null}

          {active === "appearance" ? (
            <Section title="Appearance" description="Theme and reading preferences.">
              <fieldset>
                <legend className="mb-2 text-ax-base font-medium">Theme</legend>
                <RadioGroup
                  value={settings.theme}
                  onValueChange={(value) => setTheme(value as "light" | "dark" | "system")}
                  className="flex flex-wrap gap-2"
                >
                  {(["light", "dark", "system"] as const).map((value) => (
                    <label
                      key={value}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-xl border border-ax-border px-3 py-2 capitalize",
                        settings.theme === value && "border-ax-accent bg-ax-surface",
                      )}
                    >
                      <RadioGroupItem value={value} />
                      {value}
                    </label>
                  ))}
                </RadioGroup>
              </fieldset>
              <Row label="Font size" description="Applies to conversation text.">
                <Select
                  value={settings.accessibility.fontSize}
                  onValueChange={(value) =>
                    experience.settings.update({
                      accessibility: {
                        ...settings.accessibility,
                        fontSize: value as "sm" | "base" | "lg",
                      },
                    })
                  }
                >
                  <SelectTrigger className="w-32" aria-label="Font size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sm">Small</SelectItem>
                    <SelectItem value="base">Default</SelectItem>
                    <SelectItem value="lg">Large</SelectItem>
                  </SelectContent>
                </Select>
              </Row>
              <Row label="Reduce motion" description="Disables non-essential animation.">
                <Switch
                  checked={settings.accessibility.reduceMotion}
                  onCheckedChange={(checked) =>
                    experience.settings.update({
                      accessibility: { ...settings.accessibility, reduceMotion: checked },
                    })
                  }
                  aria-label="Reduce motion"
                />
              </Row>
              <Row label="High contrast" description="Stronger borders and focus rings.">
                <Switch
                  checked={settings.accessibility.highContrast}
                  onCheckedChange={(checked) =>
                    experience.settings.update({
                      accessibility: { ...settings.accessibility, highContrast: checked },
                    })
                  }
                  aria-label="High contrast"
                />
              </Row>
            </Section>
          ) : null}

          {active === "personalization" ? (
            <Section
              title="Personalization"
              description="Tell the assistant who you are and how to respond."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="nickname">Nickname</Label>
                  <Input
                    id="nickname"
                    value={settings.personalization.nickname ?? ""}
                    onChange={(event) =>
                      experience.settings.update({
                        personalization: {
                          ...settings.personalization,
                          nickname: event.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="occupation">Occupation</Label>
                  <Input
                    id="occupation"
                    value={settings.personalization.occupation ?? ""}
                    onChange={(event) =>
                      experience.settings.update({
                        personalization: {
                          ...settings.personalization,
                          occupation: event.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="traits">Traits</Label>
                <Input
                  id="traits"
                  placeholder="e.g. concise, technical, bilingual"
                  value={settings.personalization.traits ?? ""}
                  onChange={(event) =>
                    experience.settings.update({
                      personalization: { ...settings.personalization, traits: event.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="custom-instructions">Custom instructions</Label>
                <Textarea
                  id="custom-instructions"
                  rows={5}
                  value={settings.personalization.customInstructions ?? ""}
                  placeholder="How should the assistant respond?"
                  onChange={(event) =>
                    experience.settings.update({
                      personalization: {
                        ...settings.personalization,
                        customInstructions: event.target.value,
                      },
                    })
                  }
                />
                <p className="text-[11px] text-ax-muted">
                  Sent with every request as a system instruction by the chat engine.
                </p>
              </div>
              <Row label="Memory" description="Store durable facts and include them in context.">
                <Switch
                  checked={settings.memoryEnabled}
                  onCheckedChange={(checked) =>
                    experience.settings.update({ memoryEnabled: checked })
                  }
                  aria-label="Enable memory"
                />
              </Row>
              <div className="rounded-xl border border-ax-border p-3">
                {experience.providers.memory ? (
                  <>
                    <p className="text-ax-sm font-medium">
                      Saved memories ({profile.memories.length})
                    </p>
                    <ul className="mt-2 space-y-1">
                      {profile.memories.length === 0 ? (
                        <li className="text-ax-sm text-ax-muted">No memories yet.</li>
                      ) : (
                        profile.memories.map((memory) => (
                          <li key={memory.id} className="flex items-center gap-2 text-ax-sm">
                            <span className="min-w-0 flex-1">{memory.content}</span>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Forget ${memory.content}`}
                              onClick={() => void experience.removeMemory(memory.id)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </li>
                        ))
                      )}
                    </ul>
                    <form
                      className="mt-3 flex gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void experience.addMemory(memoryDraft).then(() => setMemoryDraft(""));
                      }}
                    >
                      <Input
                        value={memoryDraft}
                        onChange={(event) => setMemoryDraft(event.target.value)}
                        placeholder="Add a fact to remember"
                        aria-label="New memory"
                      />
                      <Button type="submit" variant="secondary" disabled={!memoryDraft.trim()}>
                        Add
                      </Button>
                    </form>
                  </>
                ) : (
                  <p className="text-ax-sm text-ax-muted">
                    Memory storage is not configured for this deployment. Provide a{" "}
                    <code>MemoryProvider</code> to extract and inject durable facts; the toggle
                    above only takes effect when one is present.
                  </p>
                )}
              </div>
            </Section>
          ) : null}

          {active === "security" ? (
            <Section title="Security" description="Session and local data controls.">
              <div className="rounded-xl border border-ax-border p-3">
                <p className="flex items-center gap-1.5 text-ax-base font-medium">
                  <Monitor className="size-4 text-ax-muted" /> Current session
                </p>
                <dl className="mt-2 space-y-1 text-ax-sm text-ax-muted">
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0">Browser</dt>
                    <dd className="min-w-0 truncate">{session?.browser ?? "Detecting…"}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0">Language</dt>
                    <dd>{session?.language ?? "—"}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0">Timezone</dt>
                    <dd>{session?.timezone ?? "—"}</dd>
                  </div>
                </dl>
              </div>
              <Row
                label="Export data"
                description="Download conversations, projects, settings and memories as JSON."
              >
                <Button variant="secondary" onClick={exportData}>
                  <Download className="size-4" /> Export
                </Button>
              </Row>
              <Row
                label="Clear local data"
                description="Removes the locally persisted snapshot on the next reload."
              >
                <Button
                  variant="secondary"
                  onClick={() => {
                    void experience.providers.persistence?.clear?.();
                    toast({ title: "Local data cleared on next reload" });
                  }}
                >
                  <Eraser className="size-4" /> Clear
                </Button>
              </Row>
              <Row
                label="Sign out"
                description="Delegated to the configured AuthenticationProvider."
              >
                <Button
                  variant="secondary"
                  onClick={() => {
                    void experience.providers.auth?.signOut();
                    toast({ title: "Signed out" });
                  }}
                >
                  <LogOut className="size-4" /> Sign out
                </Button>
              </Row>
              <p className="text-ax-sm text-ax-muted">
                Server-side authorization, session revocation and multi-user isolation belong to the
                backend that implements the provider contracts; this client never enforces them by
                itself.
              </p>
            </Section>
          ) : null}

          {active === "subscription" ? (
            <Section
              title="Subscription"
              description="Plan information supplied by the host application."
            >
              <Row label="Current plan" description="Read from the authenticated profile.">
                <Badge variant="outline" className="capitalize">
                  {profile.profile.plan}
                </Badge>
              </Row>
              <Row label="Upgrade" description="Billing is not implemented in this library.">
                <Button
                  variant="secondary"
                  disabled
                  title="Billing must be implemented by the host application"
                >
                  <CreditCard className="size-4" /> Upgrade
                </Button>
              </Row>
              <p className="text-ax-sm text-ax-muted">
                No checkout is simulated. A host app can replace this section with its billing flow
                and keep the same settings surface.
              </p>
            </Section>
          ) : null}

          {active === "data" ? (
            <Section title="Data controls" description="What is stored and where.">
              <Row
                label="Improve the model"
                description="Share anonymised feedback with the provider."
              >
                <Switch
                  checked={settings.dataControls.improveModel}
                  onCheckedChange={(checked) =>
                    experience.settings.update({
                      dataControls: { ...settings.dataControls, improveModel: checked },
                    })
                  }
                  aria-label="Improve the model"
                />
              </Row>
              <Row label="Shared links" description="Allow creating public conversation links.">
                <Switch
                  checked={settings.dataControls.sharedLinks}
                  onCheckedChange={(checked) =>
                    experience.settings.update({
                      dataControls: { ...settings.dataControls, sharedLinks: checked },
                    })
                  }
                  aria-label="Allow shared links"
                />
              </Row>
              <div className="rounded-xl border border-ax-border p-3">
                <p className="flex items-center gap-1.5 text-ax-base font-medium">
                  <Archive className="size-4 text-ax-muted" /> Archived chats ({archived.length})
                </p>
                {archived.length === 0 ? (
                  <p className="mt-1 text-ax-sm text-ax-muted">No archived chats.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-ax-border">
                    {archived.slice(0, 5).map((conversation) => (
                      <li key={conversation!.id} className="flex items-center gap-2 py-1.5">
                        <span className="min-w-0 flex-1 truncate text-ax-sm">
                          {conversation!.title}
                        </span>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => experience.chat.setArchived(conversation!.id, false)}
                        >
                          Restore
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-xl border border-ax-border p-3">
                <p className="flex items-center gap-1.5 text-ax-base font-medium">
                  <Shield className="size-4 text-ax-muted" /> Shared links ({shared.length})
                </p>
                <ul className="mt-2 space-y-1.5">
                  {shared.length === 0 ? (
                    <li className="text-ax-sm text-ax-muted">No active share links.</li>
                  ) : (
                    shared.slice(0, 5).map((conversation) => (
                      <li key={conversation!.id} className="flex items-center gap-2 text-ax-sm">
                        <span className="min-w-0 flex-1 truncate">{conversation!.title}</span>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            void experience.unshareConversation(conversation!.id);
                            toast({ title: "Share link revoked" });
                          }}
                        >
                          Revoke
                        </Button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    void experience.providers.persistence?.clear?.();
                    toast({ title: "Local data cleared on next reload" });
                  }}
                >
                  <Eraser className="size-4" /> Clear local data
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    void experience.save().then(() => toast({ title: "Saved", variant: "success" }))
                  }
                >
                  Save now
                </Button>
              </div>
            </Section>
          ) : null}

          {active === "voice" ? (
            <Section title="Voice" description="Speech input and spoken responses.">
              <Row label="Speech-to-text" description="Provider availability for dictation.">
                <Badge variant={experience.voice.getState().available.stt ? "success" : "outline"}>
                  {experience.voice.getState().available.stt ? "Configured" : "Not configured"}
                </Badge>
              </Row>
              <Row label="Text-to-speech" description="Provider availability for read-aloud.">
                <Badge variant={experience.voice.getState().available.tts ? "success" : "outline"}>
                  {experience.voice.getState().available.tts ? "Configured" : "Not configured"}
                </Badge>
              </Row>
              <Row label="Realtime voice" description="Provider availability for voice mode.">
                <Badge
                  variant={experience.voice.getState().available.realtime ? "success" : "outline"}
                >
                  {experience.voice.getState().available.realtime ? "Configured" : "Not configured"}
                </Badge>
              </Row>
              <Row
                label="Read responses aloud"
                description="Automatically speak assistant messages."
              >
                <Switch
                  checked={settings.voice.autoReadResponses}
                  onCheckedChange={(checked) =>
                    experience.settings.update({
                      voice: { ...settings.voice, autoReadResponses: checked },
                    })
                  }
                  aria-label="Read responses aloud"
                />
              </Row>
            </Section>
          ) : null}

          {active === "notifications" ? (
            <Section title="Notifications" description="Choose what the experience should surface.">
              {(
                [
                  ["completion", "Response completed"],
                  ["productUpdates", "Product updates"],
                  ["research", "Research finished"],
                ] as const
              ).map(([key, label]) => (
                <Row key={key} label={label}>
                  <Switch
                    checked={settings.notifications[key]}
                    onCheckedChange={(checked) =>
                      experience.settings.update({
                        notifications: { ...settings.notifications, [key]: checked },
                      })
                    }
                    aria-label={label}
                  />
                </Row>
              ))}
            </Section>
          ) : null}

          {active === "account" ? (
            <Section title="Account" description="Identity and session.">
              <div className="flex items-center gap-3 rounded-xl border border-ax-border p-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-ax-surface-active text-ax-base font-semibold">
                  {profile.profile.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-ax-base font-medium">{profile.profile.name}</p>
                  <p className="text-ax-sm text-ax-muted">
                    {profile.profile.email ?? "Local account"}
                  </p>
                </div>
                <Badge variant="outline" className="ms-auto capitalize">
                  {profile.profile.plan}
                </Badge>
              </div>
              <Row label="Help & release notes">
                <Button variant="secondary" onClick={() => navigate(routes.settings("about"))}>
                  Open
                </Button>
              </Row>
              <Row label="Log out" description="Clears the authenticated session.">
                <Button
                  variant="secondary"
                  onClick={() => {
                    void experience.providers.auth?.signOut();
                    toast({ title: "Signed out" });
                  }}
                >
                  <LogOut className="size-4" /> Log out
                </Button>
              </Row>
              <Row label="Delete all conversations" description="Irreversible.">
                <Button variant="danger" onClick={() => setConfirmDeleteAll(true)}>
                  Delete all
                </Button>
              </Row>
            </Section>
          ) : null}

          {active === "shortcuts" ? (
            <Section title="Keyboard shortcuts" description="Available anywhere in the experience.">
              <ul className="divide-y divide-ax-border rounded-xl border border-ax-border text-ax-sm">
                {[
                  ["Search chats", "⌘ K"],
                  ["New chat", "⌘ ⇧ O"],
                  ["Toggle sidebar", "⌘ B"],
                  ["Send message", "Enter"],
                  ["New line", "Shift Enter"],
                  ["Stop generating", "Esc"],
                  ["Close overlays", "Esc"],
                  ["Navigate results", "↑ ↓"],
                ].map(([label, keys]) => (
                  <li key={label} className="flex items-center justify-between px-3 py-2">
                    <span>{label}</span>
                    <kbd className="rounded border border-ax-border bg-ax-surface px-1.5 py-0.5 font-mono text-[11px]">
                      {keys}
                    </kbd>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {active === "about" ? (
            <Section title="About" description="AI Experience library.">
              <div className="space-y-2 text-ax-sm">
                <p className="flex items-center gap-2">
                  <Badge variant="outline">v0.1.0</Badge> React experience layer
                </p>
                <p className="text-ax-muted">
                  Built as a reusable library: design tokens, headless engines and composed
                  experience components. This demo runs on the same public API that consumers use.
                </p>
                <p className="flex items-center gap-1.5 text-ax-muted">
                  <Languages className="size-4" /> Language: {settings.language} · Direction:{" "}
                  {settings.direction ?? "auto"}
                </p>
              </div>
            </Section>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteAll}
        onOpenChange={setConfirmDeleteAll}
        title="Delete all conversations?"
        description="Every chat, including archived and project chats, will be removed. Projects and settings are kept."
        confirmLabel="Delete everything"
        destructive
        onConfirm={() => {
          for (const id of chat.order) experience.chat.removeConversation(id);
          setConfirmDeleteAll(false);
          toast({ title: "All conversations deleted" });
        }}
      />
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <header>
        <h2 className="text-ax-xl font-semibold">{title}</h2>
        {description ? <p className="mt-1 text-ax-base text-ax-muted">{description}</p> : null}
      </header>
      {children}
    </section>
  );
}

function Row({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-ax-border pb-3 last:border-0">
      <div className="min-w-0">
        <p className="text-ax-base font-medium">{label}</p>
        {description ? <p className="text-ax-sm text-ax-muted">{description}</p> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
