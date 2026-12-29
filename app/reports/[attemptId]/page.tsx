"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  MinusCircle,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { usePreferences } from "@/components/shared/PreferencesProvider";
import { CachedAudioPlayer } from "@/lib/client/audio-player";
import { SCENARIOS } from "@/lib/scenarios";
import {
  buildRetryComparison,
  formatRoundedPercent,
  getPreviousComparableAttempt,
} from "@/lib/shared/scoring";

export default function CoachingReportPage() {
  const params = useParams<{ attemptId: string }>();
  const attemptId = decodeURIComponent(params.attemptId || "");
  const { hydrated, history, preferences } = usePreferences();
  const lang = preferences.coachingLanguage;
  const isKn = lang === "kn-IN";

  const playerRef = useRef<CachedAudioPlayer | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioNote, setAudioNote] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    playerRef.current = new CachedAudioPlayer();
    return () => playerRef.current?.dispose();
  }, []);

  if (!hydrated) {
    return (
      <div className="min-h-dvh flex flex-col bg-surface">
        <SiteHeader />
        <main id="main-content" className="flex-1 max-w-[980px] w-full mx-auto px-5 md:px-8 py-8 md:py-10 flex flex-col gap-6" aria-busy="true" aria-label="Loading coaching report">
          <div className="card-studio p-6 h-36 animate-pulse bg-surface-container-low" />
          <div className="card-studio p-5 h-28 animate-pulse bg-surface-container-low" />
          <div className="card-studio p-5 h-28 animate-pulse bg-surface-container-low" />
        </main>
      </div>
    );
  }

  const attempt = history.attempts.find((a) => a.attemptId === attemptId);
  if (!attempt) {
    return (
      <div className="min-h-dvh flex flex-col bg-surface">
        <SiteHeader />
        <main id="main-content" className="flex-1 max-w-xl mx-auto px-5 py-16 text-center flex flex-col items-center gap-4">
          <h1 className="text-2xl font-bold text-on-surface">
            Coaching report not found
          </h1>
          <p className="text-sm text-on-surface-variant">
            This report may have been cleared from your browser storage.
          </p>
          <Link
            href="/scenarios"
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold"
          >
            Back to Scenarios
          </Link>
        </main>
      </div>
    );
  }

  const scenario = SCENARIOS[attempt.scenarioId];
  const previous = getPreviousComparableAttempt(attempt, history.attempts);
  const comparison = previous ? buildRetryComparison(previous, attempt) : null;
  const achievedCount = attempt.objectives.filter((o) => o.score === 2).length;
  const reportIsKn = attempt.coachingLanguage === "kn-IN";

  const playCoachingSummary = async () => {
    const player = playerRef.current;
    if (!player) return;
    setAudioNote(null);

    const cacheKey = `coach:${attempt.attemptId}:${attempt.coachingLanguage}`;
    const cachedUrl = player.getCachedUrl(cacheKey);
    if (cachedUrl) {
      setIsPlaying(true);
      const ok = await player.playUrl(cacheKey, cachedUrl, {
        onEnded: () => setIsPlaying(false),
        onError: () => {
          setIsPlaying(false);
          setAudioNote("Audio could not play. Written coaching remains readable.");
        },
      });
      if (!ok) setIsPlaying(false);
      return;
    }

    setIsAudioLoading(true);
    try {
      const res = await fetch(
        `/api/sessions/${encodeURIComponent(attempt.attemptId)}/speech`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            target: "coach",
            languageCode: attempt.coachingLanguage,
          }),
        }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(
          body?.error?.message ||
            "Audio coaching is unavailable for this expired session. All text remains readable."
        );
      }
      const blob = await res.blob();
      const url = player.setCachedBlob(cacheKey, blob);
      setIsAudioLoading(false);
      setIsPlaying(true);
      const started = await player.playUrl(cacheKey, url, {
        onEnded: () => setIsPlaying(false),
        onError: () => {
          setIsPlaying(false);
          setAudioNote("Audio could not play. Written coaching remains readable.");
        },
      });
      if (!started) setIsPlaying(false);
    } catch (err) {
      setIsAudioLoading(false);
      setIsPlaying(false);
      setAudioNote(
        err instanceof Error
          ? err.message
          : "Audio unavailable. Written coaching remains readable."
      );
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-surface">
      <SiteHeader />

      <main id="main-content" className="flex-1 max-w-[980px] w-full mx-auto px-5 md:px-8 py-8 md:py-10 flex flex-col gap-6">
        {/* Top Score Summary */}
        <section className="card-studio p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-primary uppercase tracking-wide">
              Coaching Report · {scenario.title.en}
            </span>
            <h1 className="text-2xl md:text-[28px] font-bold text-on-surface tracking-tight">
              {achievedCount === 4
                ? "Strong, clear workplace communication"
                : achievedCount >= 2
                  ? "Solid progress—ready to sharpen a few details"
                  : "Good first practice—let's build on these basics"}
            </h1>
            <p className="text-sm text-on-surface-variant">
              You achieved {achievedCount} of 4 objectives fully.
            </p>
            {attempt.mode === "mock" && (
              <span className="self-start mt-1 px-2.5 py-0.5 rounded bg-warning-container text-on-warning-container text-[11px] font-semibold">
                Simulated evaluation (dev mode)
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-3 shrink-0">
            <div className="text-left md:text-right">
              <span className="block text-xs font-semibold text-on-surface-variant">
                Task completion
              </span>
              <span className="text-4xl font-bold text-on-surface tabular-nums">
                {formatRoundedPercent(attempt.totalPercent)}
              </span>
              <span className="block text-xs text-on-surface-variant tabular-nums">
                ({attempt.totalPoints} / 8 pts)
              </span>
            </div>

            {isPlaying ? (
              <button
                type="button"
                onClick={() => {
                  playerRef.current?.stop();
                  setIsPlaying(false);
                }}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-secondary text-on-secondary text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Stop Coaching Audio
              </button>
            ) : (
              <button
                type="button"
                disabled={isAudioLoading}
                onClick={() => void playCoachingSummary()}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-secondary disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                {isAudioLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {isAudioLoading ? "Preparing audio..." : "Listen to Coaching"}
              </button>
            )}
          </div>
        </section>

        {audioNote && (
          <div
            role="status"
            className="rounded-xl bg-primary-container border border-outline-variant p-3 text-xs text-on-surface-variant"
          >
            {audioNote}
          </div>
        )}

        {/* Objective Breakdown */}
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-on-surface">
            Objective-by-objective results
          </h2>
          <div className="grid grid-cols-1 gap-3">
            {attempt.objectives.map((res, idx) => {
              const obj = scenario.objectives.find((o) => o.id === res.objectiveId);
              const statusStyle =
                res.score === 2
                  ? "bg-success-container text-on-success-container"
                  : res.score === 1
                    ? "bg-warning-container text-on-warning-container"
                    : "bg-error-container text-on-error-container";
              const StatusIcon =
                res.score === 2
                  ? CheckCircle2
                  : res.score === 1
                    ? AlertCircle
                    : MinusCircle;
              const statusText =
                res.score === 2
                  ? "Achieved · 2/2"
                  : res.score === 1
                    ? "Partly achieved · 1/2"
                    : "Not demonstrated · 0/2";

              return (
                <article
                  key={res.objectiveId}
                  className="card-studio p-5 flex flex-col gap-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h3 className="text-sm md:text-base font-bold text-on-surface">
                      {idx + 1}. {obj?.label.en || res.objectiveId}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums ${statusStyle}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      {statusText}
                    </span>
                  </div>

                  {res.evidence.length > 0 && (
                    <div className="rounded-xl bg-surface-container-low border border-outline-variant/70 px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-on-surface-variant">
                        What you said:{" "}
                      </span>
                      <span className="text-on-surface italic">
                        &ldquo;{res.evidence.map((e) => e.quote).join(" / ")}&rdquo;
                      </span>
                    </div>
                  )}

                  <p
                    lang={reportIsKn ? "kn" : "en"}
                    className={`text-sm leading-relaxed text-on-surface-variant ${
                      reportIsKn ? "font-kn" : ""
                    }`}
                  >
                    {res.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Strengths & Improvements */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card-studio p-5 flex flex-col gap-3">
            <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
              Key strengths
            </h2>
            <ul className="flex flex-col gap-2">
              {attempt.strengths.map((s, i) => (
                <li
                  key={i}
                  lang={reportIsKn ? "kn" : "en"}
                  className={`text-sm text-on-surface-variant leading-relaxed ${
                    reportIsKn ? "font-kn" : ""
                  }`}
                >
                  • {s}
                </li>
              ))}
            </ul>
          </div>

          <div className="card-studio p-5 flex flex-col gap-3">
            <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" aria-hidden="true" />
              What to improve next
            </h2>
            <div className="flex flex-col gap-3">
              {attempt.improvements.map((imp, i) => (
                <div key={i} className="flex flex-col gap-1.5">
                  <p
                    lang={reportIsKn ? "kn" : "en"}
                    className={`text-sm font-semibold text-on-surface ${
                      reportIsKn ? "font-kn" : ""
                    }`}
                  >
                    {imp.advice}
                  </p>
                  <div className="rounded-xl bg-primary-container border border-outline-variant p-3">
                    <span className="block text-[11px] font-semibold text-primary mb-1">
                      Useful English phrase to try
                    </span>
                    <p className="text-sm font-medium text-on-surface">
                      &ldquo;{imp.englishExample}&rdquo;
                    </p>
                    <p
                      lang={reportIsKn ? "kn" : "en"}
                      className={`text-xs text-on-surface-variant mt-1.5 ${
                        reportIsKn ? "font-kn" : ""
                      }`}
                    >
                      {imp.explanation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Transcript Review */}
        <section className="card-studio overflow-hidden">
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="w-full px-5 py-4 flex items-center justify-between text-left"
          >
            <span className="text-sm font-bold text-on-surface">
              Review conversation transcript ({attempt.transcript.length} messages)
            </span>
            {showTranscript ? (
              <ChevronUp className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
            )}
          </button>
          {showTranscript && (
            <div className="border-t border-outline-variant/70 p-4 flex flex-col gap-2.5">
              {attempt.transcript.map((turn) => (
                <div
                  key={turn.id}
                  className="text-sm p-3 rounded-xl bg-surface-container-low border border-outline-variant/60"
                >
                  <span className="block text-[11px] font-semibold text-primary mb-0.5">
                    {turn.speaker === "learner"
                      ? `You (${turn.inputType})`
                      : scenario.characterName}
                  </span>
                  <p className="text-on-surface">{turn.text}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* AI Disclaimer (PRD §9) */}
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/70 p-3.5 flex items-start gap-2.5 text-xs text-on-surface-variant">
          <Info className="w-4 h-4 text-outline shrink-0 mt-0.5" aria-hidden="true" />
          <p className={isKn ? "font-kn" : ""}>
            This coaching report is an AI-assisted practice estimate—not an accent test or job certification. Speech transcription and automated evaluation can occasionally make mistakes, so review your transcript above.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {comparison && (
            <Link
              href={`/compare/${encodeURIComponent(attempt.attemptId)}`}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-secondary text-on-secondary text-sm font-semibold hover:bg-primary transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
              Compare with Previous Attempt ({comparison.deltaLabel})
            </Link>
          )}
          <Link
            href={`/practice/${scenario.id}`}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Practise Again
          </Link>
          <Link
            href="/scenarios"
            className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Back to Library
          </Link>
        </div>
      </main>
    </div>
  );
}
