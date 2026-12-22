"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMockAuth } from "@/components/auth/MockAuthProvider";
import { draftApi } from "@/lib/draftApi";
import { DraftSnapshot } from "@/types/draft";

function formatScore(score: number): string {
  if (score === 0) return "E";
  return score > 0 ? `+${score}` : `${score}`;
}

export default function DraftRoomPage() {
  const params = useParams<{ draftId: string }>();
  const draftId = Array.isArray(params?.draftId)
    ? params.draftId[0]
    : params?.draftId;
  const { currentUser } = useMockAuth();

  const [snapshot, setSnapshot] = useState<DraftSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [liveStatus, setLiveStatus] = useState<"connecting" | "live" | "offline">(
    "connecting"
  );
  const [activeTab, setActiveTab] = useState<"draft" | "leaderboard">("draft");
  const [search, setSearch] = useState("");
  const [hideDrafted, setHideDrafted] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadDraft = useCallback(async () => {
    if (!draftId) return;
    try {
      const data = await draftApi.getDraft(draftId);
      setSnapshot(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load draft.");
    } finally {
      setLoading(false);
    }
  }, [draftId]);

  useEffect(() => {
    loadDraft();
  }, [loadDraft]);

  // Real-time Server-Sent Events (auto-cleans up on unmount — fixes v1 listener leak).
  useEffect(() => {
    if (!draftId) return;
    const source = new EventSource(draftApi.eventsUrl(draftId));
    source.onopen = () => setLiveStatus("live");
    source.onmessage = () => {
      loadDraft();
    };
    source.onerror = () => {
      setLiveStatus("offline");
    };
    return () => {
      source.close();
    };
  }, [draftId, loadDraft]);

  const isAdmin = useMemo(() => {
    if (!snapshot || !currentUser) return false;
    return snapshot.users.some(
      (u) => u.id === currentUser.id && u.role === "admin"
    );
  }, [snapshot, currentUser]);

  const isMyTurn = useMemo(() => {
    if (!snapshot?.currentTurn || !currentUser) return false;
    return snapshot.currentTurn.userId === currentUser.id;
  }, [snapshot, currentUser]);

  const isMember = useMemo(() => {
    if (!snapshot || !currentUser) return false;
    return snapshot.users.some((u) => u.id === currentUser.id);
  }, [snapshot, currentUser]);

  const filteredPlayers = useMemo(() => {
    if (!snapshot) return [];
    const q = search.trim().toLowerCase();
    return snapshot.availablePlayers.filter((p) => {
      if (hideDrafted && p.selectedBy) return false;
      if (!q) return true;
      const fullName = `${p.first_name} ${p.last_name}`.toLowerCase();
      return (
        fullName.includes(q) || p.country.toLowerCase().includes(q)
      );
    });
  }, [snapshot, search, hideDrafted]);

  const runAction = async (fn: () => Promise<DraftSnapshot>) => {
    setBusy(true);
    setActionError(null);
    try {
      const next = await fn();
      setSnapshot(next);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleCopyShareId = async () => {
    if (!draftId) return;
    try {
      await navigator.clipboard.writeText(draftId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-6 text-sm text-gray-600">
        Loading draft room...
      </div>
    );
  }

  if (error || !snapshot) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <Link href="/" className="text-sm text-blue-600 hover:underline">
          ← Back to home
        </Link>
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || "Draft not found."}
        </div>
      </div>
    );
  }

  const { draft, tournament, users, picks, currentTurn, leaderboard, standings } =
    snapshot;
  const completedPicks = picks.filter((p) => p.player_id !== null).length;
  const progressPct =
    draft.totalPicks > 0 ? Math.round((completedPicks / draft.totalPicks) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 flex flex-col gap-5">
      {/* Header */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href="/" className="text-xs text-blue-600 hover:underline">
              ← Back to home
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">
                {draft.draftName}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  draft.status === "finished"
                    ? "bg-emerald-100 text-emerald-800"
                    : draft.status === "in_progress"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-amber-100 text-amber-800"
                }`}
              >
                {draft.status === "finished"
                  ? "Draft Complete"
                  : draft.status === "in_progress"
                    ? "Draft Live"
                    : "Lobby"}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  liveStatus === "live"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {liveStatus === "live" ? "● Live updates" : "○ Reconnecting"}
              </span>
            </div>
            {tournament && (
              <p className="mt-1 text-sm text-gray-600">
                <span className="font-medium text-gray-900">
                  {tournament.name}
                </span>{" "}
                · {tournament.course} ({tournament.country}) ·{" "}
                {tournament.start_date.slice(0, 10)}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-md bg-gray-100 px-2.5 py-1.5 text-xs font-mono text-gray-800">
              {draft.id}
            </code>
            <button
              type="button"
              onClick={handleCopyShareId}
              className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              {copied ? "Copied!" : "Copy Share ID"}
            </button>
          </div>
        </div>

        {/* Turn banner & Progress */}
        {draft.status === "in_progress" && currentTurn && (
          <div
            className={`mt-4 rounded-lg border p-3 flex flex-wrap items-center justify-between gap-2 ${
              isMyTurn
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-blue-200 bg-blue-50 text-blue-900"
            }`}
          >
            <div className="text-sm font-medium">
              Round {currentTurn.round} · Pick #{currentTurn.pick} of{" "}
              {draft.totalPicks} — Picking now:{" "}
              <span className="font-bold">{currentTurn.username}</span>
              {isMyTurn && (
                <span className="ml-2 rounded bg-emerald-600 px-2 py-0.5 text-xs text-white">
                  Your turn!
                </span>
              )}
            </div>
            <span className="text-xs font-medium">
              {completedPicks}/{draft.totalPicks} drafted ({progressPct}%)
            </span>
          </div>
        )}

        {draft.status === "finished" && (
          <div className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">
            Draft complete — good luck! Check the Leaderboard &amp; Standings
            tab to see who&apos;s leading.
          </div>
        )}

        {draft.totalPicks > 0 && (
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full bg-blue-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        {/* Controls */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {!isMember && currentUser && draft.status === "lobby" && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(() => draftApi.joinDraft(draft.id, currentUser.id))
              }
              className="rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Join as {currentUser.displayName}
            </button>
          )}

          {isAdmin && draft.status === "lobby" && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() =>
                    draftApi.randomizeOrder(draft.id, currentUser!.id)
                  )
                }
                className="rounded-md border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
              >
                Randomise Order
              </button>
              <button
                type="button"
                disabled={busy || users.length < 1}
                onClick={() =>
                  runAction(() => draftApi.startDraft(draft.id, currentUser!.id))
                }
                className="rounded-md bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Start Snake Draft
              </button>
            </>
          )}

          {isAdmin && draft.status !== "lobby" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "Reset this draft? All picks will be cleared and it will return to the lobby."
                  )
                ) {
                  runAction(() =>
                    draftApi.resetDraft(draft.id, currentUser!.id)
                  );
                }
              }}
              className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              Reset Draft
            </button>
          )}

          <div className="ml-auto flex rounded-lg border border-gray-200 p-0.5 bg-gray-50">
            <button
              type="button"
              onClick={() => setActiveTab("draft")}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "draft"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Draft Board
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("leaderboard")}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "leaderboard"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Leaderboard &amp; Standings
            </button>
          </div>
        </div>

        {!isAdmin && draft.status === "lobby" && (
          <p className="mt-2 text-xs text-gray-500">
            Only the draft admin can randomise order and start the draft. Switch
            mock users in the top-right corner to test admin and player views.
          </p>
        )}

        {!currentUser && (
          <p className="mt-2 text-xs text-red-600">
            You are signed out. Select a mock user in the top-right switcher to
            participate.
          </p>
        )}

        {actionError && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            {actionError}
          </div>
        )}
      </div>

      {/* Participants strip */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-800 mb-3">
          Draft Order ({users.length} participants)
        </h2>
        <div className="flex flex-wrap gap-2">
          {users.map((u, idx) => {
            const isPickingNow = currentTurn?.userId === u.id;
            const isActiveViewer = currentUser?.id === u.id;
            return (
              <div
                key={u.id}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                  isPickingNow
                    ? "border-emerald-400 bg-emerald-50 ring-1 ring-emerald-300"
                    : isActiveViewer
                      ? "border-blue-300 bg-blue-50"
                      : "border-gray-200 bg-gray-50"
                }`}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-[10px] font-bold text-white">
                  {u.avatarInitials}
                </span>
                <div>
                  <p className="font-semibold text-gray-900">
                    {idx + 1}. {u.displayName}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {u.role} · weight {u.draftOrderWeight.toFixed(3)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Content Tabs */}
      {activeTab === "draft" ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Available Players */}
          <section className="lg:col-span-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-semibold text-gray-900">
                Available Players ({filteredPlayers.length})
              </h2>
              <div className="flex items-center gap-2">
                <input
                  type="search"
                  placeholder="Search player or country..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:border-blue-500 focus:outline-none"
                />
                <label className="flex items-center gap-1 text-xs text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hideDrafted}
                    onChange={(e) => setHideDrafted(e.target.checked)}
                  />
                  Available only
                </label>
              </div>
            </div>

            <div className="overflow-auto max-h-[540px]">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-gray-50 text-xs uppercase text-gray-500 border-b">
                  <tr>
                    <th className="py-2 px-2">WR</th>
                    <th className="py-2 px-2">Player</th>
                    <th className="py-2 px-2">Country</th>
                    <th className="py-2 px-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredPlayers.map((p) => (
                    <tr
                      key={p.player_id}
                      className={p.selectedBy ? "bg-gray-50/70 text-gray-400" : ""}
                    >
                      <td className="py-2 px-2 text-xs font-mono">
                        #{p.world_ranking}
                      </td>
                      <td className="py-2 px-2 font-medium">
                        {p.first_name} {p.last_name}
                      </td>
                      <td className="py-2 px-2 text-xs">{p.country}</td>
                      <td className="py-2 px-2 text-right">
                        {p.selectedBy ? (
                          <span className="inline-block rounded bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-700">
                            {p.selectedBy.username}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busy || !isMyTurn || draft.status !== "in_progress"}
                            onClick={() =>
                              runAction(() =>
                                draftApi.makePick(
                                  draft.id,
                                  currentUser!.id,
                                  p.player_id
                                )
                              )
                            }
                            className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
                          >
                            Select
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Draft History */}
          <section className="lg:col-span-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="text-base font-semibold text-gray-900 mb-3">
              Draft Order &amp; History
            </h2>

            {picks.length === 0 ? (
              <p className="text-sm text-gray-500">
                Draft hasn&apos;t started yet. Once the admin clicks{" "}
                <strong>Start Snake Draft</strong>, all pick slots appear here.
              </p>
            ) : (
              <div className="overflow-auto max-h-[540px]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-gray-50 uppercase text-gray-500 border-b">
                    <tr>
                      <th className="py-2 px-2">#</th>
                      <th className="py-2 px-2">Rd</th>
                      <th className="py-2 px-2">Manager</th>
                      <th className="py-2 px-2">Player</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {picks.map((pick) => {
                      const isCurrent =
                        draft.status === "in_progress" &&
                        currentTurn?.pick === pick.pick;
                      return (
                        <tr
                          key={pick.pick}
                          className={isCurrent ? "bg-emerald-50 font-semibold" : ""}
                        >
                          <td className="py-2 px-2 font-mono">{pick.pick}</td>
                          <td className="py-2 px-2 font-mono text-gray-500">
                            {pick.round}
                          </td>
                          <td className="py-2 px-2">{pick.username}</td>
                          <td className="py-2 px-2">
                            {pick.player_last_name ? (
                              <span>
                                {pick.player_first_name} {pick.player_last_name}{" "}
                                <span className="text-gray-400">
                                  ({pick.player_country})
                                </span>
                              </span>
                            ) : isCurrent ? (
                              <span className="text-emerald-700">On the clock...</span>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* League Standings */}
          <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="text-base font-semibold text-gray-900 mb-3">
              League Standings (Combined Score to Par)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {standings.map((row) => (
                <div
                  key={row.userId}
                  className="rounded-lg border border-gray-200 bg-gray-50 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-500">
                      #{row.rank}
                    </span>
                    <span className="text-lg font-bold text-gray-900">
                      {formatScore(row.totalToPar)}
                    </span>
                  </div>
                  <p className="font-semibold text-sm text-gray-900 mt-1">
                    {row.displayName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {row.draftedCount} golfer{row.draftedCount === 1 ? "" : "s"}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Live Tournament Leaderboard */}
          <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="text-base font-semibold text-gray-900 mb-3">
              Live Tournament Leaderboard
            </h2>
            <div className="overflow-auto max-h-[540px]">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-gray-50 text-xs uppercase text-gray-500 border-b">
                  <tr>
                    <th className="py-2 px-2">Pos</th>
                    <th className="py-2 px-2">Player</th>
                    <th className="py-2 px-2">Country</th>
                    <th className="py-2 px-2">To Par</th>
                    <th className="py-2 px-2">Thru</th>
                    <th className="py-2 px-2">Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {leaderboard.map((entry) => (
                    <tr
                      key={entry.player_id}
                      className={entry.owner ? "bg-blue-50/40" : ""}
                    >
                      <td className="py-2 px-2 font-mono text-xs">
                        {entry.position}
                      </td>
                      <td className="py-2 px-2 font-medium">
                        {entry.first_name} {entry.last_name}
                      </td>
                      <td className="py-2 px-2 text-xs">{entry.country}</td>
                      <td className="py-2 px-2 font-semibold">
                        {formatScore(entry.total_to_par)}
                      </td>
                      <td className="py-2 px-2 text-xs text-gray-600">
                        {entry.holes_played === 18 ? "F" : entry.holes_played}
                      </td>
                      <td className="py-2 px-2">
                        {entry.owner ? (
                          <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
                            {entry.owner}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
