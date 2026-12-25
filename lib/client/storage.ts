"use client";

import {
  LIMITS,
  STORAGE_KEYS,
  STORAGE_SCHEMA_VERSION,
} from "@/lib/shared/constants";
import type {
  Assessment,
  Language,
  LocalHistoryState,
  LocalPreferences,
} from "@/lib/shared/types";

export const DEFAULT_PREFERENCES: LocalPreferences = {
  version: STORAGE_SCHEMA_VERSION,
  coachingLanguage: "kn-IN",
  privacyNoticeAccepted: false,
  voiceNoticeAccepted: false,
};

export const DEFAULT_HISTORY: LocalHistoryState = {
  version: STORAGE_SCHEMA_VERSION,
  attempts: [],
  activeSessionIds: [],
};

function safeGetItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemoveItem(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function loadPreferences(): LocalPreferences {
  const raw = safeGetItem(STORAGE_KEYS.PREFERENCES);
  if (!raw) return { ...DEFAULT_PREFERENCES };
  try {
    const parsed = JSON.parse(raw) as Partial<LocalPreferences>;
    if (parsed.version !== STORAGE_SCHEMA_VERSION) {
      return { ...DEFAULT_PREFERENCES };
    }
    return {
      version: STORAGE_SCHEMA_VERSION,
      coachingLanguage:
        parsed.coachingLanguage === "en-IN" ? "en-IN" : "kn-IN",
      privacyNoticeAccepted: Boolean(parsed.privacyNoticeAccepted),
      voiceNoticeAccepted: Boolean(parsed.voiceNoticeAccepted),
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: LocalPreferences): boolean {
  return safeSetItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(prefs));
}

export function updateLanguagePreference(lang: Language): LocalPreferences {
  const next: LocalPreferences = {
    ...loadPreferences(),
    coachingLanguage: lang,
  };
  savePreferences(next);
  return next;
}

export function loadHistory(): LocalHistoryState {
  const raw = safeGetItem(STORAGE_KEYS.HISTORY);
  if (!raw) return { ...DEFAULT_HISTORY };
  try {
    const parsed = JSON.parse(raw) as Partial<LocalHistoryState>;
    if (
      parsed.version !== STORAGE_SCHEMA_VERSION ||
      !Array.isArray(parsed.attempts)
    ) {
      return { ...DEFAULT_HISTORY };
    }
    return {
      version: STORAGE_SCHEMA_VERSION,
      attempts: parsed.attempts.slice(0, LIMITS.MAX_LOCAL_HISTORY),
      activeSessionIds: Array.isArray(parsed.activeSessionIds)
        ? parsed.activeSessionIds.slice(-10)
        : [],
    };
  } catch {
    return { ...DEFAULT_HISTORY };
  }
}

export function saveHistory(state: LocalHistoryState): boolean {
  return safeSetItem(
    STORAGE_KEYS.HISTORY,
    JSON.stringify({
      version: STORAGE_SCHEMA_VERSION,
      attempts: state.attempts.slice(0, LIMITS.MAX_LOCAL_HISTORY),
      activeSessionIds: state.activeSessionIds.slice(-10),
    })
  );
}

export function recordActiveSessionId(sessionId: string): void {
  const history = loadHistory();
  if (!history.activeSessionIds.includes(sessionId)) {
    history.activeSessionIds = [...history.activeSessionIds, sessionId].slice(
      -10
    );
    saveHistory(history);
  }
}

export function removeActiveSessionId(sessionId: string): void {
  const history = loadHistory();
  history.activeSessionIds = history.activeSessionIds.filter(
    (id) => id !== sessionId
  );
  saveHistory(history);
}

export function saveCompletedAttempt(assessment: Assessment): LocalHistoryState {
  const history = loadHistory();
  const filtered = history.attempts.filter(
    (a) => a.attemptId !== assessment.attemptId
  );
  const sameScenarioPrev = filtered
    .filter(
      (a) =>
        a.scenarioId === assessment.scenarioId &&
        a.rubricVersion === assessment.rubricVersion
    )
    .sort(
      (a, b) =>
        new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime()
    )[0];

  const enriched: Assessment = {
    ...assessment,
    previousAttemptId:
      assessment.previousAttemptId ?? sameScenarioPrev?.attemptId,
  };

  const next: LocalHistoryState = {
    version: STORAGE_SCHEMA_VERSION,
    attempts: [enriched, ...filtered].slice(0, LIMITS.MAX_LOCAL_HISTORY),
    activeSessionIds: history.activeSessionIds,
  };
  saveHistory(next);
  return next;
}

export function clearAllLocalStorage(): void {
  safeRemoveItem(STORAGE_KEYS.HISTORY);
  safeRemoveItem(STORAGE_KEYS.PREFERENCES);
}
