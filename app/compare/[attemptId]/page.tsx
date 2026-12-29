"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { usePreferences } from "@/components/shared/PreferencesProvider";
import { SCENARIOS } from "@/lib/scenarios";
import {
  buildRetryComparison,
  formatRoundedPercent,
  getPreviousComparableAttempt,
} from "@/lib/shared/scoring";

export default function RetryComparisonPage() {
  const params = useParams<{ attemptId: string }>();
  const attemptId = decodeURIComponent(params.attemptId || "");
  const { hydrated, history } = usePreferences();

  if (!hydrated) {
    return (
      <div className="min-h-dvh flex flex-col bg-surface">
        <SiteHeader />
        <main id="main-content" className="flex-1 max-w-[960px] w-full mx-auto px-5 md:px-8 py-8 md:py-10 flex flex-col gap-6" aria-busy="true" aria-label="Loading retry comparison">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="card-studio h-28 animate-pulse bg-surface-container-low" />
            <div className="card-studio h-28 animate-pulse bg-surface-container-low" />
            <div className="card-studio h-28 animate-pulse bg-surface-container-low" />
          </div>
          <div className="card-studio h-56 animate-pulse bg-surface-container-low" />
        </main>
      </div>
    );
  }

  const current = history.attempts.find((a) => a.attemptId === attemptId);
  const previous = current
    ? getPreviousComparableAttempt(current, history.attempts)
    : null;
  const comparison =
    current && previous ? buildRetryComparison(previous, current) : null;

  if (!current || !comparison) {
    return (
      <div className="min-h-dvh flex flex-col bg-surface">
        <SiteHeader />
        <main id="main-content" className="flex-1 max-w-xl mx-auto px-5 py-16 text-center flex flex-col items-center gap-4">
          <h1 className="text-2xl font-bold text-on-surface">
            No previous attempt to compare yet
          </h1>
          <p className="text-sm text-on-surface-variant">
            Complete the same scenario twice under the same rubric to view an objective-by-objective retry comparison.
          </p>
          <Link
            href="/scenarios"
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold"
          >
            Choose a Scenario
          </Link>
        </main>
      </div>
    );
  }

  const scenario = SCENARIOS[current.scenarioId];
  const reportIsKn = current.coachingLanguage === "kn-IN";
  const OutcomeIcon =
    comparison.outcome === "improved"
      ? TrendingUp
      : comparison.outcome === "decreased"
        ? TrendingDown
        : Minus;

  const outcomeStyle =
    comparison.outcome === "improved"
      ? "bg-success-container text-on-success-container"
      : comparison.outcome === "decreased"
        ? "bg-warning-container text-on-warning-container"
        : "bg-secondary-container text-on-secondary-container";

  const outcomeMessage =
    comparison.outcome === "improved"
      ? "Strong step forward compared to your previous attempt."
      : comparison.outcome === "decreased"
        ? "Scores can vary across conversations—review which objective slipped and try once more."
        : "Consistent result across both attempts. Pick one objective below to push higher.";

  return (
    <div className="min-h-dvh flex flex-col bg-surface">
      <SiteHeader />

      <main id="main-content" className="flex-1 max-w-[960px] w-full mx-auto px-5 md:px-8 py-8 md:py-10 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`/reports/${encodeURIComponent(current.attemptId)}`}
            className="inline-flex items-center gap-1.5 min-h-[40px] rounded-md text-sm font-semibold text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Coaching Report
          </Link>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-primary">
            Same-scenario comparison · {scenario.title.en}
          </span>
          <h1 className="text-2xl md:text-[32px] font-bold tracking-tight text-on-surface">
            How your retry compared
          </h1>
        </div>

        {/* Score Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card-studio p-5 flex flex-col gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">
              Previous attempt
            </span>
            <span className="text-3xl font-bold text-on-surface tabular-nums">
              {formatRoundedPercent(comparison.previous.totalPercent)}
            </span>
            <span className="text-xs text-on-surface-variant tabular-nums">
              {comparison.previous.totalPoints} / 8 objective points
            </span>
          </div>

          <div className="card-studio p-5 flex flex-col gap-1 border-primary/50">
            <span className="text-xs font-semibold text-primary">
              Current attempt
            </span>
            <span className="text-3xl font-bold text-on-surface tabular-nums">
              {formatRoundedPercent(comparison.current.totalPercent)}
            </span>
            <span className="text-xs text-on-surface-variant tabular-nums">
              {comparison.current.totalPoints} / 8 objective points
            </span>
          </div>

          <div className={`rounded-2xl p-5 flex flex-col gap-1.5 ${outcomeStyle}`}>
            <span className="text-xs font-semibold inline-flex items-center gap-1">
              <OutcomeIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Change
            </span>
            <span className="text-3xl font-bold tabular-nums">
              {comparison.deltaLabel}
            </span>
            <span className="text-xs leading-relaxed opacity-90">
              {outcomeMessage}
            </span>
          </div>
        </section>

        {/* Objective Diffs */}
        <section className="card-studio p-5 md:p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold text-on-surface">
            Objective-by-objective changes
          </h2>
          <div className="flex flex-col gap-3">
            {comparison.objectiveDiffs.map((item, idx) => {
              const obj = scenario.objectives.find(
                (o) => o.id === item.objectiveId
              );
              const badgeClass =
                item.status === "improved"
                  ? "bg-success-container text-on-success-container"
                  : item.status === "decreased"
                    ? "bg-warning-container text-on-warning-container"
                    : "bg-surface-container-low text-on-surface-variant";
              const label =
                item.status === "improved"
                  ? "Improved"
                  : item.status === "decreased"
                    ? "Needs practice"
                    : "Unchanged";

              return (
                <div
                  key={item.objectiveId}
                  className="rounded-xl border border-outline-variant/80 bg-surface p-4 flex flex-col gap-1.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-sm font-bold text-on-surface">
                      {idx + 1}. {obj?.label.en || item.objectiveId}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums ${badgeClass}`}
                    >
                      {item.previousScore}
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      {item.currentScore} · {label}
                    </span>
                  </div>
                  <p
                    lang={reportIsKn ? "kn" : "en"}
                    className={`text-xs text-on-surface-variant leading-relaxed ${
                      reportIsKn ? "font-kn" : ""
                    }`}
                  >
                    {item.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/practice/${scenario.id}`}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Practise This Scenario Again
          </Link>
          <Link
            href="/scenarios"
            className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Choose Another Scenario
          </Link>
        </div>
      </main>
    </div>
  );
}
