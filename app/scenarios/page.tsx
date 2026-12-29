"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { usePreferences } from "@/components/shared/PreferencesProvider";
import { UI_COPY, pickText } from "@/lib/i18n";
import { SCENARIO_LIST } from "@/lib/scenarios";
import {
  formatRoundedPercent,
  summarizeScenarioProgress,
} from "@/lib/shared/scoring";

export default function ScenariosPage() {
  const { preferences, history, hydrated } = usePreferences();
  const lang = preferences.coachingLanguage;
  const isKn = lang === "kn-IN";

  const totalAttempts = hydrated ? history.attempts.length : 0;
  const practicedScenarios = hydrated
    ? new Set(history.attempts.map((a) => a.scenarioId)).size
    : 0;
  const latestAttempt = hydrated ? history.attempts[0] ?? null : null;

  return (
    <div className="min-h-dvh flex flex-col bg-surface">
      <SiteHeader />

      <main id="main-content" className="flex-1 max-w-[1280px] w-full mx-auto px-5 md:px-8 py-8 md:py-10">
        {/* Heading */}
        <div className="flex flex-col gap-2 mb-6">
          <h1
            className={`text-2xl md:text-[32px] font-bold tracking-tight text-on-surface ${
              isKn ? "font-kn" : ""
            }`}
          >
            {pickText(UI_COPY.library.title, lang)}
          </h1>
          <p
            className={`text-sm md:text-base text-on-surface-variant ${
              isKn ? "font-kn" : ""
            }`}
          >
            {pickText(UI_COPY.library.subtitle, lang)}{" "}
            {pickText(UI_COPY.library.coachingLabel, lang)}{" "}
            <span className="font-semibold text-on-surface">
              {isKn ? "ಕನ್ನಡ (Kannada)" : "English"}
            </span>
            .
          </p>
        </div>

        {/* Status Banner */}
        {totalAttempts > 0 && latestAttempt ? (
          <div className="rounded-2xl bg-primary-container border border-outline-variant p-5 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-base font-bold text-on-surface">
                Welcome back — {practicedScenarios} scenario
                {practicedScenarios === 1 ? "" : "s"} practised
              </p>
              <p className="text-sm text-on-surface-variant tabular-nums">
                Latest attempt:{" "}
                <strong className="text-on-surface">
                  {formatRoundedPercent(latestAttempt.totalPercent)}
                </strong>{" "}
                ({latestAttempt.totalPoints} / 8 objective points).
              </p>
            </div>
            <Link
              href="/progress"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              {pickText(UI_COPY.library.viewHistory, lang)}
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl bg-primary-container border border-outline-variant p-5 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <p
                className={`text-base font-bold text-on-surface ${
                  isKn ? "font-kn" : ""
                }`}
              >
                {pickText(UI_COPY.library.firstTimeTitle, lang)}
              </p>
              <p
                className={`text-sm text-on-surface-variant ${
                  isKn ? "font-kn" : ""
                }`}
              >
                {pickText(UI_COPY.library.firstTimeBody, lang)}
              </p>
            </div>
            <Link
              href="/scenarios/help-customer"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span className={isKn ? "font-kn" : ""}>
                {pickText(UI_COPY.library.startBeginner, lang)}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        )}

        {/* 3 Scenario Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SCENARIO_LIST.map((scenario) => {
            const summary = hydrated
              ? summarizeScenarioProgress(scenario.id, history.attempts)
              : { count: 0, latest: null, best: null, latestDeltaLabel: null };

            const badgeClass =
              scenario.difficulty === "Beginner"
                ? "bg-success-container text-on-success-container"
                : scenario.difficulty === "Intermediate"
                  ? "bg-warning-container text-on-warning-container"
                  : "bg-secondary-container text-on-secondary-container";

            return (
              <article
                key={scenario.id}
                className="card-studio-interactive overflow-hidden flex flex-col"
              >
                <div className="relative h-44 w-full bg-surface-container-low">
                  <Image
                    src={scenario.image}
                    alt={scenario.imageAlt}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`px-2.5 py-1 rounded-lg font-semibold ${badgeClass}`}
                    >
                      {scenario.difficulty}
                    </span>
                    <span className="inline-flex items-center gap-1 text-on-surface-variant tabular-nums">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {pickText(scenario.durationLabel, lang)}
                    </span>
                  </div>

                  <h2
                    className={`text-lg font-bold text-on-surface ${
                      isKn ? "font-kn" : ""
                    }`}
                  >
                    {pickText(scenario.title, lang)}
                  </h2>

                  <p
                    className={`text-sm text-on-surface-variant leading-relaxed flex-1 ${
                      isKn ? "font-kn" : ""
                    }`}
                  >
                    {pickText(scenario.shortDescription, lang)}
                  </p>

                  {/* Status row */}
                  <div className="pt-2 flex items-center justify-between gap-2 text-xs border-t border-outline-variant/70">
                    {summary.count > 0 && summary.best ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-success font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          {summary.count} attempt{summary.count === 1 ? "" : "s"}
                        </span>
                        <span className="font-semibold text-on-surface tabular-nums">
                          Best: {formatRoundedPercent(summary.best.totalPercent)}
                          {summary.latestDeltaLabel ? ` (${summary.latestDeltaLabel})` : ""}
                        </span>
                      </>
                    ) : (
                      <>
                        <span
                          className={`text-on-surface-variant ${
                            isKn ? "font-kn" : ""
                          }`}
                        >
                          {pickText(UI_COPY.library.notStarted, lang)}
                        </span>
                        {scenario.recommendedFirst ? (
                          <span className="inline-flex items-center gap-1 text-primary font-semibold">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            {pickText(UI_COPY.library.recommended, lang)}
                          </span>
                        ) : (
                          <span className="text-on-surface-variant font-medium">
                            {pickText(UI_COPY.library.objectivesCount, lang)}
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  <Link
                    href={`/scenarios/${scenario.id}`}
                    className="mt-1 w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <span className={isKn ? "font-kn" : ""}>
                      {pickText(UI_COPY.library.openBriefing, lang)}
                    </span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
