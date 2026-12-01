/* oxlint-disable t3code/no-untranslated-copy -- CompanyOS War-Room Group Chat is authored natively in Spanish for this fork */
import { useEffect, useState } from "react";
import {
  BotIcon,
  HashIcon,
  PlayIcon,
  PlusIcon,
  RefreshCwIcon,
  SendIcon,
  SwordsIcon,
  UserIcon,
} from "lucide-react";

import { cn } from "../../lib/utils";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { companyOsApi, type CompanyOsDebate, type CompanyOsOverview } from "./companyOsApi";
import { formatShortModelLabel } from "./companyOsSidebarUtils";

type GroupRoomSelection =
  | { kind: "debate"; debateId: string }
  | { kind: "channel"; channel: string };

const STANCE_LABELS: Record<string, string> = {
  proposal: "Propuesta",
  critique: "Crítica Red-Team",
  evidence: "Evidencia",
  rebuttal: "Contra-propuesta",
  synthesis: "Síntesis",
  vote: "Voto",
};

function formatShortTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function CompanyOsWarRoomGroup({
  overview,
  initialDebateId,
  onRefresh,
  onLaunchLiveDebate,
}: {
  overview: CompanyOsOverview;
  initialDebateId?: string | undefined;
  onRefresh: () => Promise<void>;
  onLaunchLiveDebate?: (debate: CompanyOsDebate) => Promise<void>;
}) {
  const matchedInitial = initialDebateId
    ? overview.debates.find((d) => d.id === initialDebateId)
    : undefined;
  const defaultSelection: GroupRoomSelection = matchedInitial
    ? { kind: "debate", debateId: matchedInitial.id }
    : overview.debates[0]
      ? { kind: "debate", debateId: overview.debates[0].id }
      : { kind: "channel", channel: overview.channels[0]?.channel ?? "war-room" };

  const [selection, setSelection] = useState<GroupRoomSelection>(defaultSelection);
  const [showNewDebate, setShowNewDebate] = useState(false);
  const [newTopic, setNewTopic] = useState("");
  const [newQuestion, setNewQuestion] = useState("");
  const [newChannelName, setNewChannelName] = useState("");
  const [composerText, setComposerText] = useState("");
  const [busy, setBusy] = useState(false);
  const [livePolling, setLivePolling] = useState(true);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- polls War-Room messages every 5s while watching live group debates
  useEffect(() => {
    if (!livePolling) return;
    const timer = window.setInterval(() => {
      void onRefresh();
    }, 5_000);
    return () => {
      window.clearInterval(timer);
    };
  }, [livePolling, onRefresh]);

  const agentsBySlug = new Map(overview.agents.map((a) => [a.slug, a] as const));

  const activeDebate =
    selection.kind === "debate"
      ? (overview.debates.find((d) => d.id === selection.debateId) ?? overview.debates[0] ?? null)
      : null;

  const channelNames = Array.from(
    new Set([
      "war-room",
      "general",
      ...overview.channels.map((c) => c.channel),
      ...(selection.kind === "channel" ? [selection.channel] : []),
    ]),
  );

  const activeChannelName = selection.kind === "channel" ? selection.channel : null;
  const activeChannelMessages = activeChannelName
    ? overview.recentChannelMessages.filter((m) => m.channel === activeChannelName)
    : [];

  const handleCreateDebate = async (launchWithBots: boolean) => {
    if (!newTopic.trim() || !newQuestion.trim()) return;
    setBusy(true);
    setErrMsg(null);
    try {
      const created = await companyOsApi.startDebate(overview.company.slug, {
        topic: newTopic.trim(),
        question: newQuestion.trim(),
        maxRounds: 4,
      });
      setNewTopic("");
      setNewQuestion("");
      setShowNewDebate(false);
      setSelection({ kind: "debate", debateId: created.id });
      await onRefresh();
      if (launchWithBots && onLaunchLiveDebate) {
        await onLaunchLiveDebate(created);
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSendMessage = async () => {
    const text = composerText.trim();
    if (!text) return;
    setBusy(true);
    setErrMsg(null);
    try {
      if (selection.kind === "debate" && activeDebate) {
        await companyOsApi.postDebateEntry(activeDebate.id, {
          agentSlug: "ceo",
          stance: "proposal",
          content: text,
          round: activeDebate.current_round,
        });
      } else if (activeChannelName) {
        await companyOsApi.postChannel(overview.company.slug, {
          channel: activeChannelName,
          fromAgent: "ceo",
          content: text,
        });
      }
      setComposerText("");
      await onRefresh();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  // Group debate entries by round for clear visual dividers
  const entriesByRound = new Map<number, CompanyOsDebate["entries"]>();
  if (activeDebate) {
    for (const entry of activeDebate.entries) {
      const bucket = entriesByRound.get(entry.round) ?? [];
      bucket.push(entry);
      entriesByRound.set(entry.round, bucket);
    }
  }
  const sortedRounds = Array.from(entriesByRound.keys()).toSorted((a, b) => a - b);

  return (
    <div className="flex flex-col gap-3">
      {errMsg ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground">
          {errMsg}
        </div>
      ) : null}

      <div className="grid min-h-[540px] grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left column: Debates + Group Channels list */}
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <SwordsIcon className="size-3.5" />
              Debates War-Room ({overview.debates.length})
            </span>
            <Button size="xs" onClick={() => setShowNewDebate((open) => !open)}>
              <PlusIcon className="size-3" />
              Nuevo
            </Button>
          </div>

          {showNewDebate ? (
            <div className="flex flex-col gap-2 rounded-md border border-border bg-background/60 p-2.5">
              <Input
                placeholder="Tema (ej. Apagar Meta Ads SC hoy)"
                value={newTopic}
                onChange={(e) => setNewTopic(e.currentTarget.value)}
              />
              <Textarea
                rows={2}
                placeholder="Pregunta concreta para que debatan los bots y el Bar Raiser..."
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.currentTarget.value)}
              />
              <div className="flex flex-wrap gap-1.5">
                {onLaunchLiveDebate ? (
                  <Button
                    size="xs"
                    disabled={busy || !newTopic.trim() || !newQuestion.trim()}
                    onClick={() => void handleCreateDebate(true)}
                  >
                    <PlayIcon className="size-3" />
                    Crear y debatir ahora
                  </Button>
                ) : null}
                <Button
                  size="xs"
                  variant="outline"
                  disabled={busy || !newTopic.trim() || !newQuestion.trim()}
                  onClick={() => void handleCreateDebate(false)}
                >
                  Solo abrir sala
                </Button>
              </div>
            </div>
          ) : null}

          <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
            {overview.debates.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                Sin debates todavía. Crea uno arriba para ver a tus bots discutir en 4 rondas con el
                Bar Raiser.
              </p>
            ) : (
              overview.debates.map((d) => {
                const isSelected =
                  selection.kind === "debate" &&
                  (selection.debateId === d.id || activeDebate?.id === d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelection({ kind: "debate", debateId: d.id })}
                    className={cn(
                      "flex flex-col gap-1 rounded-md border px-2.5 py-2 text-left transition-colors",
                      isSelected
                        ? "border-foreground/25 bg-accent text-foreground"
                        : "border-transparent hover:bg-accent/50 text-foreground/85",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold">{d.topic}</span>
                      <Badge
                        size="sm"
                        variant={
                          d.status === "open"
                            ? "warning"
                            : d.status === "converged"
                              ? "success"
                              : "outline"
                        }
                      >
                        R{d.current_round}/{d.max_rounds}
                      </Badge>
                    </div>
                    <span className="text-3xs text-muted-foreground">
                      {d.entries.length} mensajes · {d.status}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-border/60 pt-2">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <HashIcon className="size-3.5" />
                Canales Grupales
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              {channelNames.map((ch) => {
                const count = overview.channels.find((c) => c.channel === ch)?.messageCount ?? 0;
                const isSelected = selection.kind === "channel" && selection.channel === ch;
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setSelection({ kind: "channel", channel: ch })}
                    className={cn(
                      "flex items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                      isSelected
                        ? "bg-accent font-medium text-foreground"
                        : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                    )}
                  >
                    <span className="truncate">#{ch}</span>
                    {count > 0 ? (
                      <span className="rounded bg-background/70 px-1.5 text-3xs">{count}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex gap-1.5">
              <Input
                placeholder="nuevo-canal"
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newChannelName.trim()) {
                    setSelection({
                      kind: "channel",
                      channel: newChannelName.trim().toLowerCase().replace(/^#/, ""),
                    });
                    setNewChannelName("");
                  }
                }}
              />
              <Button
                size="xs"
                variant="outline"
                disabled={!newChannelName.trim()}
                onClick={() => {
                  setSelection({
                    kind: "channel",
                    channel: newChannelName.trim().toLowerCase().replace(/^#/, ""),
                  });
                  setNewChannelName("");
                }}
              >
                Abrir
              </Button>
            </div>
          </div>
        </div>

        {/* Right column: Live Group Chat Stream */}
        <div className="flex flex-col rounded-lg border border-border bg-card lg:col-span-8">
          {/* Room header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="min-w-0 flex-1">
              {selection.kind === "debate" && activeDebate ? (
                <>
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-semibold">{activeDebate.topic}</h3>
                    <Badge
                      variant={
                        activeDebate.status === "open"
                          ? "warning"
                          : activeDebate.status === "converged"
                            ? "success"
                            : "outline"
                      }
                    >
                      {activeDebate.status} · Ronda {activeDebate.current_round}/
                      {activeDebate.max_rounds}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{activeDebate.question}</p>
                </>
              ) : (
                <>
                  <h3 className="text-sm font-semibold">#{activeChannelName ?? "war-room"}</h3>
                  <p className="text-xs text-muted-foreground">
                    Canal grupal interno de {overview.company.name}. Escribe aquí para coordinar con
                    todos los bots.
                  </p>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {selection.kind === "debate" && activeDebate && onLaunchLiveDebate ? (
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => void onLaunchLiveDebate(activeDebate)}
                >
                  <PlayIcon className="size-3" />
                  Debatir en vivo
                </Button>
              ) : null}
              <Button
                size="xs"
                variant={livePolling ? "secondary" : "ghost"}
                onClick={() => setLivePolling((on) => !on)}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    livePolling ? "animate-pulse bg-success" : "bg-muted-foreground/50",
                  )}
                />
                {livePolling ? "En vivo (5s)" : "Pausado"}
              </Button>
              <Button size="icon-xs" variant="ghost" onClick={() => void onRefresh()}>
                <RefreshCwIcon className="size-3.5" />
              </Button>
            </div>
          </div>

          {/* Message stream */}
          <div className="flex max-h-[460px] flex-1 flex-col gap-3 overflow-y-auto p-4">
            {selection.kind === "debate" && activeDebate ? (
              <>
                {activeDebate.entries.length === 0 ? (
                  <div className="my-auto flex flex-col items-center gap-2 py-8 text-center text-xs text-muted-foreground">
                    <SwordsIcon className="size-6 opacity-50" />
                    <p>
                      Sala abierta esperando intervenciones. Pulsa <strong>Debatir en vivo</strong>{" "}
                      arriba para que tus especialistas y el Bar Raiser (Claude Opus 5.5) discutan
                      aquí en 4 rondas.
                    </p>
                  </div>
                ) : (
                  sortedRounds.map((roundNum) => {
                    const roundEntries = entriesByRound.get(roundNum) ?? [];
                    return (
                      <div key={roundNum} className="flex flex-col gap-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-px flex-1 bg-border/70" />
                          <span className="rounded-full bg-accent px-2.5 py-0.5 text-3xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Ronda {roundNum}
                            {roundNum === 2 ? " · Fuego Cruzado Bar Raiser" : ""}
                          </span>
                          <div className="h-px flex-1 bg-border/70" />
                        </div>

                        {roundEntries.map((entry) => {
                          const isCeo = entry.agent_slug === "ceo";
                          const isBarRaiser = entry.agent_slug === "bar-raiser";
                          const agentInfo = agentsBySlug.get(entry.agent_slug);
                          return (
                            <div
                              key={entry.id}
                              className={cn(
                                "flex flex-col gap-1.5 rounded-lg border p-3 text-xs",
                                isCeo
                                  ? "ml-8 border-primary/40 bg-primary/10"
                                  : isBarRaiser
                                    ? "mr-4 border-warning/50 bg-warning-surface/20"
                                    : "mr-8 border-border/70 bg-background/60",
                              )}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-accent text-foreground">
                                    {isCeo ? (
                                      <UserIcon className="size-3" />
                                    ) : isBarRaiser ? (
                                      <SwordsIcon className="size-3 text-warning" />
                                    ) : (
                                      <BotIcon className="size-3" />
                                    )}
                                  </span>
                                  <span className="font-semibold text-foreground">
                                    {isCeo ? "Martin (CEO)" : (agentInfo?.name ?? entry.agent_slug)}
                                  </span>
                                  {agentInfo ? (
                                    <span className="rounded bg-accent px-1.5 py-0.5 font-mono text-3xs text-muted-foreground">
                                      {formatShortModelLabel(agentInfo.model)}
                                    </span>
                                  ) : null}
                                  <Badge size="sm" variant={isBarRaiser ? "warning" : "secondary"}>
                                    {STANCE_LABELS[entry.stance] ?? entry.stance}
                                  </Badge>
                                </div>
                                <span className="text-3xs text-muted-foreground">
                                  {formatShortTime(entry.created_at)}
                                </span>
                              </div>
                              <p className="whitespace-pre-wrap leading-relaxed text-foreground/95">
                                {entry.content}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })
                )}

                {activeDebate.decision_summary ? (
                  <div className="mt-2 rounded-lg border border-success/40 bg-success/10 p-3 text-xs">
                    <div className="mb-1 font-semibold text-success-foreground">
                      Decisión final del War-Room (Disagree &amp; Commit)
                    </div>
                    <p className="whitespace-pre-wrap text-foreground">
                      {activeDebate.decision_summary}
                    </p>
                    {activeDebate.dissenting_notes ? (
                      <p className="mt-1.5 text-2xs text-muted-foreground">
                        <b>Notas de disenso:</b> {activeDebate.dissenting_notes}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : (
              <>
                {activeChannelMessages.length === 0 ? (
                  <p className="my-auto py-8 text-center text-xs text-muted-foreground">
                    Sin mensajes todavía en #{activeChannelName}. Escribe abajo como CEO para
                    iniciar la conversación grupal.
                  </p>
                ) : (
                  activeChannelMessages.map((msg) => {
                    const isCeo = msg.from_agent_slug === "ceo";
                    const isBarRaiser = msg.from_agent_slug === "bar-raiser";
                    const agentInfo = agentsBySlug.get(msg.from_agent_slug);
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex flex-col gap-1 rounded-lg border p-3 text-xs",
                          isCeo
                            ? "ml-8 border-primary/40 bg-primary/10"
                            : isBarRaiser
                              ? "mr-4 border-warning/50 bg-warning-surface/20"
                              : "mr-8 border-border/70 bg-background/60",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">
                            {isCeo ? "Martin (CEO)" : (agentInfo?.name ?? msg.from_agent_slug)}
                          </span>
                          <span className="text-3xs text-muted-foreground">
                            {formatShortTime(msg.created_at)}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed text-foreground/95">
                          {msg.content}
                        </p>
                      </div>
                    );
                  })
                )}
              </>
            )}
          </div>

          {/* CEO interactive composer */}
          <div className="flex items-center gap-2 border-t border-border p-3">
            <Input
              placeholder={
                selection.kind === "debate" && activeDebate
                  ? "Intervenir como CEO en este debate..."
                  : `Escribir como CEO en #${activeChannelName ?? "war-room"}...`
              }
              value={composerText}
              onChange={(e) => setComposerText(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSendMessage();
                }
              }}
            />
            <Button
              size="sm"
              disabled={busy || !composerText.trim()}
              onClick={() => void handleSendMessage()}
            >
              <SendIcon className="size-3.5" />
              Enviar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
