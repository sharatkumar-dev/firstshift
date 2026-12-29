"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { usePreferences } from "@/components/shared/PreferencesProvider";
import { SCENARIO_LIST, SCENARIOS } from "@/lib/scenarios";
import {
  formatRoundedPercent,
  summarizeScenarioProgress,
} from "@/lib/shared/scoring";

export default function ProgressSettingsPage() {
  const {
    hydrated,
    preferences,
    history,
    setCoachingLanguage,
    clearAllData,
  } = usePreferences();

  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const isKn = preferences.coachingLanguage === "kn-IN";
  const attempts = hydrated ? history.attempts : [];

  const handleClear = async () => {
    setClearing(true);
    try {
      await clearAllData();
      setConfirmClear(false);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-surface">
      <SiteHeader />

      <main id="main-content" className="flex-1 max-w-[1040px] w-full mx-auto px-5 md:px-8 py-8 md:py-10 flex flex-col gap-8">
        <div>
          <span
            className={`text-xs font-semibold text-primary uppercase tracking-wide ${
              isKn ? "font-kn" : ""
            }`}
          >
            {isKn ? "ಪ್ರಗತಿ ಮತ್ತು ಸೆಟ್ಟಿಂಗ್ಸ್" : "Progress & Settings"}
          </span>
          <h1
            className={`text-2xl md:text-[32px] font-bold tracking-tight text-on-surface mt-1 ${
              isKn ? "font-kn" : ""
            }`}
          >
            {isKn
              ? "ನಿಮ್ಮ ಅಭ್ಯಾಸದ ಇತಿಹಾಸ ಮತ್ತು ಸೆಟ್ಟಿಂಗ್ಸ್"
              : "Your practice history & settings"}
          </h1>
          <p
            className={`text-sm text-on-surface-variant mt-1 ${
              isKn ? "font-kn" : ""
            }`}
          >
            {isKn
              ? "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಸಲಾಗಿದೆ—ಯಾವುದೇ ಖಾತೆ ಅಥವಾ ಕ್ಲೌಡ್ ಪ್ರೊಫೈಲ್ ಅಗತ್ಯವಿಲ್ಲ."
              : "Saved locally on this browser—no account or cloud profile required."}
          </p>
        </div>

        {/* Scenario Summary Cards */}
        <section className="flex flex-col gap-3">
          <h2 className={`text-lg font-bold text-on-surface ${isKn ? "font-kn" : ""}`}>
            {isKn ? "ಸನ್ನಿವೇಶಗಳ ಅಂಕಗಳು" : "Scenario scores"}
          </h2>
          {attempts.length === 0 ? (
            <div className="card-studio p-8 text-center flex flex-col items-center gap-3">
              <p className={`text-base font-bold text-on-surface ${isKn ? "font-kn" : ""}`}>
                {isKn ? "ಇನ್ನೂ ಯಾವುದೇ ಅಭ್ಯಾಸ ಪ್ರಯತ್ನಗಳಿಲ್ಲ" : "No practice attempts yet"}
              </p>
              <p className={`text-sm text-on-surface-variant max-w-md ${isKn ? "font-kn" : ""}`}>
                {isKn
                  ? "ನಿಮ್ಮ ಮೊದಲ ಕೆಲಸದ ಸಂಭಾಷಣೆ ಮುಗಿದ ನಂತರ, ನಿಮ್ಮ ಅಂಕಗಳು ಮತ್ತು ಹೋಲಿಕೆಗಳು ಇಲ್ಲಿ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಕಾಣಿಸುತ್ತವೆ."
                  : "Once you finish your first workplace conversation, your scores and retry comparisons will appear here automatically."}
              </p>
              <Link
                href="/scenarios"
                className="mt-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary"
              >
                <span className={isKn ? "font-kn" : ""}>
                  {isKn ? "ಸನ್ನಿವೇಶಗಳನ್ನು ನೋಡಿ" : "Browse Scenarios"}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SCENARIO_LIST.map((scenario) => {
                const summary = summarizeScenarioProgress(
                  scenario.id,
                  attempts
                );
                return (
                  <article
                    key={scenario.id}
                    className="card-studio p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-on-surface-variant">
                        {scenario.difficulty}
                      </span>
                      <span className="text-on-surface-variant tabular-nums">
                        {isKn
                          ? `${summary.count} ಪ್ರಯತ್ನ`
                          : `${summary.count} attempt${summary.count === 1 ? "" : "s"}`}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-on-surface">
                      {scenario.title.en}
                    </h3>
                    {summary.latest && summary.best ? (
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="rounded-xl bg-surface-container-low p-3">
                          <span className={`block text-[11px] text-on-surface-variant ${isKn ? "font-kn" : ""}`}>
                            {isKn ? "ಇತ್ತೀಚಿನದು" : "Latest"}
                          </span>
                          <span className="text-xl font-bold text-on-surface tabular-nums">
                            {formatRoundedPercent(summary.latest.totalPercent)}
                          </span>
                        </div>
                        <div className="rounded-xl bg-primary-container p-3">
                          <span className={`block text-[11px] text-primary ${isKn ? "font-kn" : ""}`}>
                            {isKn ? "ಅತ್ಯುತ್ತಮ" : "Best"}
                          </span>
                          <span className="text-xl font-bold text-on-surface tabular-nums">
                            {formatRoundedPercent(summary.best.totalPercent)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className={`text-xs text-on-surface-variant py-3 ${isKn ? "font-kn" : ""}`}>
                        {isKn ? "ಇನ್ನೂ ಪ್ರಯತ್ನಿಸಿಲ್ಲ" : "Not attempted yet"}
                      </p>
                    )}
                    <div className="pt-2 border-t border-outline-variant/70 text-xs font-semibold">
                      {summary.count >= 2 && summary.latest ? (
                        <Link
                          href={`/compare/${encodeURIComponent(summary.latest.attemptId)}`}
                          className={`text-primary hover:underline ${isKn ? "font-kn" : ""}`}
                        >
                          {isKn ? "ಹೋಲಿಕೆ ನೋಡಿ" : "View retry comparison"}{" "}
                          {summary.latestDeltaLabel
                            ? `(${summary.latestDeltaLabel})`
                            : ""}{" "}
                          →
                        </Link>
                      ) : (
                        <Link
                          href={`/scenarios/${scenario.id}`}
                          className={`text-primary hover:underline ${isKn ? "font-kn" : ""}`}
                        >
                          {summary.count === 0
                            ? isKn
                              ? "ಸನ್ನಿವೇಶ ಪ್ರಾರಂಭಿಸಿ"
                              : "Start scenario"
                            : isKn
                              ? "ಮತ್ತೆ ಅಭ್ಯಾಸ ಮಾಡಿ"
                              : "Practise again"}{" "}
                          →
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Completed Attempts List */}
        {attempts.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className={`text-lg font-bold text-on-surface ${isKn ? "font-kn" : ""}`}>
              {isKn ? "ಪೂರ್ಣಗೊಂಡ ಪ್ರಯತ್ನಗಳು" : "Completed attempts"}
            </h2>
            <div className="card-studio divide-y divide-outline-variant/70 overflow-hidden">
              {attempts.map((a) => {
                const sc = SCENARIOS[a.scenarioId];
                const dt = new Date(a.finishedAt).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                });
                return (
                  <Link
                    key={a.attemptId}
                    href={`/reports/${encodeURIComponent(a.attemptId)}`}
                    className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-surface-container-low transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-on-surface truncate">
                        {sc.title.en}
                      </p>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {dt} ·{" "}
                        {a.coachingLanguage === "kn-IN"
                          ? "Kannada coaching"
                          : "English coaching"}
                        {a.mode === "mock" ? " · Simulated" : ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-base font-bold text-on-surface tabular-nums">
                        {formatRoundedPercent(a.totalPercent)}
                      </span>
                      <span className="block text-[11px] text-on-surface-variant tabular-nums">
                        {a.totalPoints} / 8 pts
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Settings */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card-studio p-5 flex flex-col gap-3">
            <h2 className={`text-base font-bold text-on-surface ${isKn ? "font-kn" : ""}`}>
              {isKn ? "ಮಾರ್ಗದರ್ಶನ ಭಾಷೆ" : "Coaching language"}
            </h2>
            <p className={`text-xs text-on-surface-variant leading-relaxed ${isKn ? "font-kn" : ""}`}>
              {isKn
                ? "ಅಭ್ಯಾಸ ಸಂಭಾಷಣೆಗಳು ಯಾವಾಗಲೂ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿರುತ್ತವೆ. ಸೂಚನೆ ಮತ್ತು ಮಾರ್ಗದರ್ಶನಕ್ಕಾಗಿ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ."
                : "Practice conversations are always in English. Choose the language for instructions and coaching feedback."}
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setCoachingLanguage("kn-IN")}
                aria-pressed={isKn}
                className={`min-h-[48px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 ${
                  isKn
                    ? "bg-primary-container border-primary text-on-surface"
                    : "bg-surface-container-lowest border-outline-variant text-on-surface-variant"
                }`}
              >
                <span lang="kn" className="font-kn">
                  ಕನ್ನಡ (Kannada)
                </span>
                {isKn && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={() => setCoachingLanguage("en-IN")}
                aria-pressed={!isKn}
                className={`min-h-[48px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 ${
                  !isKn
                    ? "bg-primary-container border-primary text-on-surface"
                    : "bg-surface-container-lowest border-outline-variant text-on-surface-variant"
                }`}
              >
                <span>English</span>
                {!isKn && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="card-studio p-5 flex flex-col justify-between gap-3">
            <div>
              <h2 className={`text-base font-bold text-on-surface ${isKn ? "font-kn" : ""}`}>
                {isKn ? "ಸ್ಥಳೀಯ ಸಾಧನದ ಡೇಟಾ" : "Local device data"}
              </h2>
              <p className={`text-xs text-on-surface-variant leading-relaxed mt-1 ${isKn ? "font-kn" : ""}`}>
                {isKn
                  ? "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಉಳಿಸಿರುವ ಎಲ್ಲಾ ಪ್ರಯತ್ನಗಳು ಮತ್ತು ಅಂಕಗಳನ್ನು ತೆಗೆದುಹಾಕಿ. ಇದನ್ನು ಹಿಂಪಡೆಯಲು ಸಾಧ್ಯವಿಲ್ಲ."
                  : "Remove all saved attempts, scores, and active temporary session data. This cannot be undone."}
              </p>
            </div>
            {confirmClear ? (
              <div className="rounded-xl bg-error-container border border-error/30 p-3 flex items-center justify-between gap-2 flex-wrap">
                <span className={`text-xs font-bold text-on-error-container ${isKn ? "font-kn" : ""}`}>
                  {isKn ? "ಎಲ್ಲಾ ಸ್ಥಳೀಯ ಪ್ರಗತಿ ಅಳಿಸಬೇಕೇ?" : "Clear all local progress?"}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={clearing}
                    onClick={() => void handleClear()}
                    className={`min-h-[44px] sm:min-h-[38px] px-4 rounded-lg bg-error text-on-error text-xs font-semibold disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error focus-visible:ring-offset-2 ${isKn ? "font-kn" : ""}`}
                  >
                    {clearing
                      ? isKn
                        ? "ಅಳಿಸಲಾಗುತ್ತಿದೆ..."
                        : "Clearing..."
                      : isKn
                        ? "ಹೌದು, ಅಳಿಸಿ"
                        : "Yes, Clear"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className={`min-h-[44px] sm:min-h-[38px] px-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isKn ? "font-kn" : ""}`}
                  >
                    {isKn ? "ರದ್ದುಮಾಡಿ" : "Cancel"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className={`self-start inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-error/40 text-error text-xs font-semibold hover:bg-error-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error focus-visible:ring-offset-2 ${isKn ? "font-kn" : ""}`}
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                {isKn ? "ಸ್ಥಳೀಯ ಇತಿಹಾಸ ಅಳಿಸಿ" : "Clear Local History"}
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
