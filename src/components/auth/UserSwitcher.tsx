"use client";

import React from "react";
import { useMockAuth } from "@/components/auth/MockAuthProvider";

export default function UserSwitcher() {
  const { users, currentUser, backendOnline, switchUser, signOut } =
    useMockAuth();

  return (
    <div className="flex items-center gap-2">
      <span
        title={
          backendOnline === true
            ? "Python backend connected"
            : backendOnline === false
              ? "Python backend offline (run: npm run backend)"
              : "Checking backend..."
        }
        className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
          backendOnline === true
            ? "bg-emerald-900/60 text-emerald-200 border border-emerald-700"
            : backendOnline === false
              ? "bg-amber-900/60 text-amber-200 border border-amber-700"
              : "bg-gray-800 text-gray-300 border border-gray-700"
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            backendOnline === true
              ? "bg-emerald-400"
              : backendOnline === false
                ? "bg-amber-400"
                : "bg-gray-400"
          }`}
        />
        {backendOnline === true
          ? "API Live"
          : backendOnline === false
            ? "API Offline"
            : "..."}
      </span>

      <select
        aria-label="Switch mock user"
        value={currentUser?.id || "__signed_out__"}
        onChange={(e) => {
          if (e.target.value === "__signed_out__") {
            signOut();
          } else {
            switchUser(e.target.value);
          }
        }}
        className="rounded-lg border border-gray-600 bg-gray-800 px-3 py-1.5 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.displayName} ({u.avatarInitials})
          </option>
        ))}
        <option value="__signed_out__">Signed out</option>
      </select>
    </div>
  );
}
