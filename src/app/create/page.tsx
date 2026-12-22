"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMockAuth } from "@/components/auth/MockAuthProvider";
import { draftApi } from "@/lib/draftApi";
import { DraftFixture, DraftTour } from "@/types/draft";

export default function CreateDraftPage() {
  const router = useRouter();
  const { currentUser } = useMockAuth();

  const [draftName, setDraftName] = useState("");
  const [tours, setTours] = useState<DraftTour[]>([]);
  const [selectedTourKey, setSelectedTourKey] = useState("");
  const [fixtures, setFixtures] = useState<DraftFixture[]>([]);
  const [tournamentId, setTournamentId] = useState("");
  const [rounds, setRounds] = useState(0); // 0 = auto-calc based on participant count
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    draftApi
      .listTours()
      .then((res) => {
        setTours(res.tours);
        if (res.tours[0]) {
          const first = res.tours[0];
          setSelectedTourKey(`${first.tour_id}/${first.season_id}`);
        }
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!selectedTourKey) return;
    const [tourId, seasonStr] = selectedTourKey.split("/");
    setFixtures([]);
    setTournamentId("");
    draftApi
      .listFixtures(tourId, Number(seasonStr))
      .then((res) => {
        setFixtures(res.fixtures);
        if (res.fixtures[0]) {
          setTournamentId(res.fixtures[0].id);
        }
      })
      .catch((err: Error) => setError(err.message));
  }, [selectedTourKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setError("Please select a mock user in the top-right corner first.");
      return;
    }
    if (!draftName.trim() || !selectedTourKey || !tournamentId) {
      setError("Please fill out Draft Name, Tour, and Tournament.");
      return;
    }

    const [tourId, seasonStr] = selectedTourKey.split("/");
    setSubmitting(true);
    setError(null);
    try {
      const snapshot = await draftApi.createDraft({
        draftName: draftName.trim(),
        tourId,
        seasonId: Number(seasonStr),
        tournamentId,
        userId: currentUser.id,
        rounds,
      });
      router.push(`/draft/${snapshot.draft.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create draft.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl p-6 text-gray-800">
      <div className="mb-6">
        <Link href="/" className="text-sm text-blue-600 hover:underline">
          ← Back to home
        </Link>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">Create Draft</h1>
        <p className="mt-1 text-sm text-gray-600">
          Start a new golf draft and share the generated ID with your friends.
        </p>
      </div>

      {!currentUser && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          You are signed out. Select a mock user in the top-right switcher to
          create a draft.
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label
            htmlFor="draftName"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Draft Name
          </label>
          <input
            id="draftName"
            type="text"
            required
            placeholder="e.g. Weekend Majors League"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label
            htmlFor="tour"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Tour
          </label>
          <select
            id="tour"
            required
            value={selectedTourKey}
            onChange={(e) => setSelectedTourKey(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select a tour...</option>
            {tours.map((t) => (
              <option
                key={`${t.tour_id}/${t.season_id}`}
                value={`${t.tour_id}/${t.season_id}`}
              >
                {t.tour_name} — {t.season_id}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="tournament"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Tournament (Stroke Play)
          </label>
          <select
            id="tournament"
            required
            value={tournamentId}
            onChange={(e) => setTournamentId(e.target.value)}
            disabled={fixtures.length === 0}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          >
            <option value="">Select a tournament...</option>
            {fixtures.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} — {f.course} ({f.start_date.slice(0, 10)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="rounds"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Rounds
          </label>
          <select
            id="rounds"
            value={rounds}
            onChange={(e) => setRounds(Number(e.target.value))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value={0}>Auto (recommended based on player count)</option>
            <option value={2}>2 rounds (quick test)</option>
            <option value={3}>3 rounds</option>
            <option value={4}>4 rounds</option>
            <option value={5}>5 rounds</option>
            <option value={6}>6 rounds</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={submitting || !currentUser}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Creating..." : "Create Draft"}
        </button>
      </form>
    </div>
  );
}
