"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useMockAuth } from "@/components/auth/MockAuthProvider";
import { draftApi } from "@/lib/draftApi";
import { DraftSummary } from "@/types/draft";

const STATUS_BADGE: Record<DraftSummary["status"], { label: string; cls: string }> = {
  lobby: { label: "Lobby", cls: "bg-amber-100 text-amber-800" },
  in_progress: { label: "In Progress", cls: "bg-blue-100 text-blue-800" },
  finished: { label: "Complete", cls: "bg-emerald-100 text-emerald-800" },
};

export default function UserDraftsList() {
  const { currentUser, backendOnline } = useMockAuth();
  const [drafts, setDrafts] = useState<DraftSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) {
      setDrafts([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    draftApi
      .getUserDrafts(currentUser.id)
      .then((res) => {
        if (!cancelled) setDrafts(res.drafts);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  if (backendOnline === false) {
    return (
      <div className="w-full rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-semibold">Python backend is not running</p>
        <p className="mt-1">
          Start the standalone FastAPI + SQLite backend in another terminal to use
          the full mocked draft flow:
        </p>
        <pre className="mt-2 rounded bg-amber-100 px-3 py-2 font-mono text-xs">
          npm run backend
        </pre>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="w-full rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        You are signed out. Pick a mock user in the top-right switcher to create,
        join, or view your drafts.
      </div>
    );
  }

  return (
    <section className="w-full rounded-xl border border-gray-200 bg-white/90 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-lg font-semibold text-gray-900">
          {currentUser.displayName}&apos;s Drafts
        </h2>
        <span className="text-xs text-gray-500">
          {drafts.length} {drafts.length === 1 ? "draft" : "drafts"}
        </span>
      </div>

      {loading && <p className="text-sm text-gray-500">Loading drafts...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && !error && drafts.length === 0 && (
        <p className="text-sm text-gray-600">
          No drafts yet. Create a new draft or join one with a share ID (try{" "}
          <Link href="/join" className="text-blue-600 underline">
            masters-demo
          </Link>
          ).
        </p>
      )}

      {!loading && drafts.length > 0 && (
        <ul className="divide-y divide-gray-100">
          {drafts.map((d) => {
            const badge = STATUS_BADGE[d.status];
            const displayPick =
              d.status === "finished"
                ? `${d.totalPicks}/${d.totalPicks} picks`
                : d.status === "in_progress"
                  ? `Pick ${d.currentPick}/${d.totalPicks}`
                  : `${d.memberCount} players`;

            return (
              <li
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/draft/${d.id}`}
                      className="font-semibold text-gray-900 hover:text-blue-600"
                    >
                      {d.draftName}
                    </Link>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                    {d.role === "admin" && (
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600">
                        admin
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {d.tournamentName} · {displayPick} · Share ID:{" "}
                    <code className="rounded bg-gray-100 px-1">{d.id}</code>
                  </p>
                </div>
                <Link
                  href={`/draft/${d.id}`}
                  className="rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-700"
                >
                  Open draft
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
