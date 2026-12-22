"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMockAuth } from "@/components/auth/MockAuthProvider";
import { draftApi } from "@/lib/draftApi";
import { DraftSummary } from "@/types/draft";

export default function JoinDraftPage() {
  const router = useRouter();
  const { currentUser } = useMockAuth();

  const [draftId, setDraftId] = useState("");
  const [openDrafts, setOpenDrafts] = useState<DraftSummary[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    draftApi
      .listDrafts()
      .then((res) => setOpenDrafts(res.drafts))
      .catch((err: Error) => setError(err.message));
  }, []);

  const joinById = async (targetId: string) => {
    if (!currentUser) {
      setError("Please select a mock user in the top-right corner first.");
      return;
    }
    const trimmed = targetId.trim();
    if (!trimmed) {
      setError("Enter a Draft Share ID.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await draftApi.joinDraft(trimmed, currentUser.id);
      router.push(`/draft/${trimmed}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join draft.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl p-6 text-gray-800">
      <div className="mb-6">
        <Link href="/" className="text-sm text-blue-600 hover:underline">
          ← Back to home
        </Link>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">Join Draft</h1>
        <p className="mt-1 text-sm text-gray-600">
          Enter a share ID from a friend — or pick an existing lobby below.
        </p>
      </div>

      {!currentUser && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          You are signed out. Select a mock user in the top-right switcher to
          join a draft.
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          joinById(draftId);
        }}
        className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label
            htmlFor="draftId"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Draft Share ID
          </label>
          <input
            id="draftId"
            type="text"
            required
            placeholder="e.g. masters-demo"
            value={draftId}
            onChange={(e) => setDraftId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !currentUser}
          className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Joining..." : "Join Draft"}
        </button>
      </form>

      {openDrafts.length > 0 && (
        <section className="mt-6 rounded-xl border border-gray-200 bg-white/90 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">
            Available Drafts
          </h2>
          <ul className="divide-y divide-gray-100">
            {openDrafts.map((d) => (
              <li
                key={d.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {d.draftName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {d.tournamentName} · {d.status} · {d.memberCount} players ·{" "}
                    <code className="rounded bg-gray-100 px-1">{d.id}</code>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={submitting || !currentUser}
                  onClick={() => joinById(d.id)}
                  className="rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-700 disabled:opacity-50"
                >
                  {d.status === "lobby" ? "Join" : "View"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
