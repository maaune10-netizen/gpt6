"use client";

import * as React from "react";
import { Check, MoreHorizontal, Plug, ShieldCheck, Unplug } from "lucide-react";
import type { AppDefinition, AppConnection } from "@ai-experience/core";
import { Badge, Spinner } from "@ai-experience/primitives/display";
import { Button, IconButton } from "@ai-experience/primitives/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ai-experience/primitives/dialog";
import { EmptyState, SearchInput } from "@ai-experience/primitives/states";
import { useToast } from "@ai-experience/primitives/toast";
import { useEngineState, useExperience } from "../hooks";
import { MenuRenderer } from "../menus/menu-renderer";

export function AppsPage() {
  const experience = useExperience();
  const apps = useEngineState(experience.apps);
  const { toast } = useToast();
  const [query, setQuery] = React.useState("");
  const [details, setDetails] = React.useState<AppDefinition | null>(null);

  const filtered = apps.apps.filter((app) => {
    const text = `${app.name} ${app.description} ${app.category ?? ""}`.toLowerCase();
    return text.includes(query.toLowerCase());
  });

  const connectionFor = (appId: string): AppConnection | undefined => apps.connections[appId];

  const connect = async (app: AppDefinition) => {
    await experience.apps.connect(app.id);
    const state = experience.apps.getState();
    if (state.error)
      toast({ title: "Could not connect", description: state.error, variant: "error" });
    else toast({ title: `${app.name} connected`, variant: "success" });
  };

  const connectedCount = Object.values(apps.connections).filter(
    (connection) => connection.status === "connected",
  ).length;

  return (
    <div className="ax-scrollbar h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-5 py-8">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-ax-2xl font-semibold">Apps</h1>
            <p className="mt-1 text-ax-base text-ax-muted">
              Connect tools so the assistant can act on your data with explicit permissions.
            </p>
          </div>
          <Badge variant="outline">{connectedCount} connected</Badge>
        </header>

        {!apps.apps.length && experience.apps.isConfigured ? (
          <div className="mt-6 flex items-center gap-2 text-ax-sm text-ax-muted">
            <Spinner /> Loading apps…
          </div>
        ) : null}

        {apps.error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-ax-danger/30 bg-ax-danger/5 px-3 py-2 text-ax-sm text-ax-danger-soft-fg"
          >
            {apps.error}
          </p>
        ) : null}

        <div className="mt-5 max-w-sm">
          <SearchInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onClear={() => setQuery("")}
            placeholder="Search apps"
            aria-label="Search apps"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-ax-border">
            <EmptyState
              icon={<Plug />}
              title={query ? "No matching apps" : "No apps registered"}
              description={
                query
                  ? "Try a different name or category."
                  : "Register applications with `apps` on AIExperience or provide an ApplicationsProvider."
              }
            />
          </div>
        ) : (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((app) => {
              const connection = connectionFor(app.id);
              const connected = connection?.status === "connected";
              return (
                <li
                  key={app.id}
                  className="flex flex-col rounded-2xl border border-ax-border bg-ax-bg p-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-ax-surface text-ax-fg">
                      {app.icon ? (
                        <img src={app.icon} alt="" className="size-6 rounded" />
                      ) : (
                        <Plug className="size-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-ax-md font-semibold">{app.name}</p>
                        {connected ? <Check className="size-3.5 text-ax-success" /> : null}
                      </div>
                      <p className="text-[11px] text-ax-subtle">
                        {app.developer ?? app.category ?? "Integration"}
                      </p>
                    </div>
                    {connected ? <Badge variant="success">Connected</Badge> : null}
                  </div>
                  <p className="mt-2 line-clamp-3 flex-1 text-ax-sm text-ax-muted">
                    {app.description}
                  </p>
                  <div className="mt-3 flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant={connected ? "secondary" : "primary"}
                      disabled={!experience.apps.isConfigured || apps.pendingAppId === app.id}
                      loading={apps.pendingAppId === app.id}
                      onClick={() =>
                        connected ? void experience.apps.disconnect(app.id) : void connect(app)
                      }
                    >
                      {connected ? <Unplug className="size-3.5" /> : <Plug className="size-3.5" />}
                      {connected ? "Disconnect" : "Connect"}
                    </Button>
                    <MenuRenderer
                      align="end"
                      items={[
                        {
                          id: "details",
                          label: "Details",
                          icon: "settings",
                          onSelect: () => setDetails(app),
                        },
                        ...(app.docsUrl
                          ? [
                              {
                                id: "docs",
                                label: "Documentation",
                                icon: "arrow-up-right",
                                onSelect: () =>
                                  window.open(app.docsUrl, "_blank", "noopener,noreferrer"),
                              },
                            ]
                          : []),
                        {
                          id: "copy-id",
                          label: "Copy app id",
                          icon: "copy",
                          onSelect: () => {
                            void navigator.clipboard?.writeText(app.id).catch(() => undefined);
                            toast({ title: "App id copied", description: app.id });
                          },
                        },
                      ]}
                    >
                      <IconButton label={`Options for ${app.name}`} size="sm">
                        <MoreHorizontal className="size-4" />
                      </IconButton>
                    </MenuRenderer>
                  </div>
                  {!experience.apps.isConfigured ? (
                    <p className="mt-2 text-[11px] text-ax-subtle">
                      Requires an ApplicationsProvider.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {!experience.apps.isConfigured ? (
          <p className="mt-6 rounded-xl border border-ax-border bg-ax-surface px-3 py-2 text-ax-sm text-ax-muted">
            Integrations are not configured for this deployment. Connections are never simulated:
            plug in an
            <code className="mx-1">ApplicationsProvider</code> to enable OAuth and tool execution.
          </p>
        ) : null}
      </div>

      <Dialog open={Boolean(details)} onOpenChange={(open) => !open && setDetails(null)}>
        <DialogContent>
          {details ? (
            <>
              <DialogHeader>
                <DialogTitle>{details.name}</DialogTitle>
                <DialogDescription>{details.description}</DialogDescription>
              </DialogHeader>
              <dl className="space-y-2 text-ax-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ax-muted">Developer</dt>
                  <dd>{details.developer ?? "Unknown"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ax-muted">Authentication</dt>
                  <dd className="capitalize">{details.auth ?? "none"}</dd>
                </div>
                <div>
                  <dt className="mb-1 text-ax-muted">Capabilities</dt>
                  <dd className="flex flex-wrap gap-1">
                    {(details.capabilities ?? []).map((capability) => (
                      <Badge key={capability} variant="outline">
                        {capability}
                      </Badge>
                    ))}
                  </dd>
                </div>
                <div>
                  <dt className="mb-1 flex items-center gap-1 text-ax-muted">
                    <ShieldCheck className="size-3.5" /> Permissions
                  </dt>
                  <dd className="flex flex-wrap gap-1">
                    {(details.permissions ?? []).map((permission) => (
                      <Badge key={permission} variant="outline">
                        {permission}
                      </Badge>
                    ))}
                  </dd>
                </div>
              </dl>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
