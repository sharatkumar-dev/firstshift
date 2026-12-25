"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  clearAllLocalStorage,
  DEFAULT_HISTORY,
  DEFAULT_PREFERENCES,
  loadHistory,
  loadPreferences,
  saveCompletedAttempt,
  savePreferences,
} from "@/lib/client/storage";
import type {
  Assessment,
  Language,
  LocalHistoryState,
  LocalPreferences,
} from "@/lib/shared/types";

type PreferencesContextValue = {
  hydrated: boolean;
  preferences: LocalPreferences;
  history: LocalHistoryState;
  setCoachingLanguage: (lang: Language) => void;
  acceptPrivacyNotice: () => void;
  acceptVoiceNotice: () => void;
  addCompletedAttempt: (assessment: Assessment) => void;
  clearAllData: () => Promise<void>;
  refreshHistory: () => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [preferences, setPreferences] =
    useState<LocalPreferences>(DEFAULT_PREFERENCES);
  const [history, setHistory] = useState<LocalHistoryState>(DEFAULT_HISTORY);

  useEffect(() => {
    setPreferences(loadPreferences());
    setHistory(loadHistory());
    setHydrated(true);
  }, []);

  const setCoachingLanguage = useCallback((lang: Language) => {
    setPreferences((prev) => {
      const next = { ...prev, coachingLanguage: lang };
      savePreferences(next);
      return next;
    });
  }, []);

  const acceptPrivacyNotice = useCallback(() => {
    setPreferences((prev) => {
      const next = { ...prev, privacyNoticeAccepted: true };
      savePreferences(next);
      return next;
    });
  }, []);

  const acceptVoiceNotice = useCallback(() => {
    setPreferences((prev) => {
      const next = { ...prev, voiceNoticeAccepted: true };
      savePreferences(next);
      return next;
    });
  }, []);

  const addCompletedAttempt = useCallback((assessment: Assessment) => {
    const next = saveCompletedAttempt(assessment);
    setHistory(next);
  }, []);

  const refreshHistory = useCallback(() => {
    setHistory(loadHistory());
  }, []);

  const clearAllData = useCallback(async () => {
    const current = loadHistory();
    const idsToDelete = new Set([
      ...current.activeSessionIds,
      ...current.attempts.map((a) => a.attemptId),
    ]);

    await Promise.allSettled(
      Array.from(idsToDelete).map((id) =>
        fetch(`/api/sessions/${encodeURIComponent(id)}`, {
          method: "DELETE",
        })
      )
    );

    clearAllLocalStorage();
    setHistory({ ...DEFAULT_HISTORY });
    setPreferences({ ...DEFAULT_PREFERENCES });
  }, []);

  return (
    <PreferencesContext.Provider
      value={{
        hydrated,
        preferences,
        history,
        setCoachingLanguage,
        acceptPrivacyNotice,
        acceptVoiceNotice,
        addCompletedAttempt,
        clearAllData,
        refreshHistory,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return ctx;
}
