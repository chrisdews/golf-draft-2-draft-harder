"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { draftApi } from "@/lib/draftApi";
import { MockUser } from "@/types/draft";

const STORAGE_KEY = "golf-draft-mock-user-id";

const FALLBACK_USERS: MockUser[] = [
  {
    id: "user-chris",
    displayName: "Chris Dews",
    email: "chris@example.com",
    avatarInitials: "CD",
  },
  {
    id: "user-alice",
    displayName: "Alice Fairway",
    email: "alice@example.com",
    avatarInitials: "AF",
  },
  {
    id: "user-bob",
    displayName: "Bob Bunker",
    email: "bob@example.com",
    avatarInitials: "BB",
  },
  {
    id: "user-sam",
    displayName: "Sam Birdie",
    email: "sam@example.com",
    avatarInitials: "SB",
  },
];

interface MockAuthContextValue {
  users: MockUser[];
  currentUser: MockUser | null;
  backendOnline: boolean | null;
  switchUser: (userId: string) => void;
  signOut: () => void;
  createMockUser: (displayName: string, email: string) => Promise<MockUser>;
  refreshUsers: () => Promise<void>;
}

const MockAuthContext = createContext<MockAuthContextValue | null>(null);

export function MockAuthProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<MockUser[]>(FALLBACK_USERS);
  const [currentUserId, setCurrentUserId] = useState<string | null>("user-chris");
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  const refreshUsers = useCallback(async () => {
    try {
      const { users: loaded } = await draftApi.listUsers();
      setUsers(loaded);
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "signed-out") {
      setCurrentUserId(null);
    } else if (saved) {
      setCurrentUserId(saved);
    }
    refreshUsers();
  }, [refreshUsers]);

  const switchUser = useCallback((userId: string) => {
    setCurrentUserId(userId);
    window.localStorage.setItem(STORAGE_KEY, userId);
  }, []);

  const signOut = useCallback(() => {
    setCurrentUserId(null);
    window.localStorage.setItem(STORAGE_KEY, "signed-out");
  }, []);

  const createMockUser = useCallback(
    async (displayName: string, email: string) => {
      const { user } = await draftApi.createUser({ displayName, email });
      setUsers((prev) => [...prev, user]);
      switchUser(user.id);
      setBackendOnline(true);
      return user;
    },
    [switchUser]
  );

  const currentUser = useMemo(
    () => (currentUserId ? users.find((u) => u.id === currentUserId) || null : null),
    [currentUserId, users]
  );

  const value = useMemo<MockAuthContextValue>(
    () => ({
      users,
      currentUser,
      backendOnline,
      switchUser,
      signOut,
      createMockUser,
      refreshUsers,
    }),
    [users, currentUser, backendOnline, switchUser, signOut, createMockUser, refreshUsers]
  );

  return (
    <MockAuthContext.Provider value={value}>{children}</MockAuthContext.Provider>
  );
}

export function useMockAuth(): MockAuthContextValue {
  const ctx = useContext(MockAuthContext);
  if (!ctx) {
    throw new Error("useMockAuth must be used inside MockAuthProvider");
  }
  return ctx;
}
