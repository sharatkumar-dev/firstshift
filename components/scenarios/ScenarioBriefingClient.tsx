"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  MapPin,
  Mic,
  UserCheck,
} from "lucide-react";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { usePreferences } from "@/components/shared/PreferencesProvider";
import { UI_COPY, pickText } from "@/lib/i18n";
import type { Scenario } from "@/lib/shared/types";

export function ScenarioBriefingClient({ scenario }: { scenario: Scenario }) {
  const { preferences } = usePreferences();
  const lang = preferences.coachingLanguage;
  const isKn = lang === "kn-IN";

  const badgeClass =
    scenario.difficulty === "Beginner"
      ? "bg-success-container text-on-success-container"
      : scenario.difficulty === "Intermediate"
        ? "bg-warning-container text-on-warning-container"
        : "bg-secondary-container text-on-secondary-container";

  return (
    <div className="min-h-dvh flex flex-col bg-surface">
      <SiteHeader />

      <main id="main-content" className="flex-1 max-w-[1040px] w-full mx-auto px-5 md:px-8 py-6 md:py-10">
        <div className="mb-5">
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className={isKn ? "font-kn" : ""}>
              {pickText(UI_COPY.nav.allScenarios, lang)}
            </span>
          </Link>
        </div>

        {/* Header */}
        <div className="flex flex-col gap-2 mb-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className={`px-2.5 py-1 rounded-lg font-semibold ${badgeClass}`}>
              {scenario.difficulty}
            </span>
            <span className="inline-flex items-center gap-1 text-on-surface-variant tabular-nums">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {pickText(scenario.durationLabel, lang)} · Up to 6 replies
            </span>
          </div>

          <h1 className="text-2xl md:text-[32px] font-bold tracking-tight text-on-surface">
            {scenario.title.en}
          </h1>
          {isKn && (
            <p lang="kn" className="font-kn text-base text-on-surface-variant">
              {scenario.title.kn}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Column */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* The Situation Card */}
            <section className="card-studio p-5 md:p-6 flex flex-col gap-4">
              <h2 className="text-lg font-bold text-on-surface">
                {UI_COPY.briefing.situation.en}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-surface-container-low border border-outline-variant/70 p-3.5 flex items-start gap-2.5">
                  <MapPin
                    className="w-4 h-4 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-xs">
                    <span className="block text-on-surface-variant">
                      {UI_COPY.briefing.setting.en}
                    </span>
                    <span className="block font-semibold text-on-surface mt-0.5">
                      {scenario.setting.en}
                    </span>
                    <span className="block text-on-surface-variant mt-0.5">
                      {scenario.settingMeta.en}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-surface-container-low border border-outline-variant/70 p-3.5 flex items-start gap-2.5">
                  <UserCheck
                    className="w-4 h-4 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-xs">
                    <span className="block text-on-surface-variant">
                      {UI_COPY.briefing.yourRole.en}
                    </span>
                    <span className="block font-semibold text-on-surface mt-0.5">
                      {scenario.learnerRole.en}
                    </span>
                    <span className="block text-on-surface-variant mt-0.5">
                      {UI_COPY.briefing.roleNote.en}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-sm md:text-[15px] leading-relaxed text-on-surface">
                {scenario.situation.en}
              </p>

              {isKn && (
                <div className="rounded-xl bg-primary-container/70 border border-outline-variant p-3.5">
                  <p
                    lang="kn"
                    className="font-kn text-sm leading-relaxed text-on-surface"
                  >
                    {scenario.situation.kn}
                  </p>
                </div>
              )}
            </section>

            {/* Four Objectives */}
            <section className="card-studio p-5 md:p-6 flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-bold text-on-surface">
                  {UI_COPY.briefing.objectivesTitle.en}
                </h2>
                <p className="text-xs md:text-sm text-on-surface-variant mt-1">
                  {UI_COPY.briefing.objectivesNote.en}
                </p>
              </div>

              <ol className="flex flex-col gap-3">
                {scenario.objectives.map((obj, index) => (
                  <li
                    key={obj.id}
                    className="flex items-start gap-3 rounded-xl border border-outline-variant/80 bg-surface p-3.5"
                  >
                    <span className="w-7 h-7 rounded-full bg-primary-container text-primary font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                      {index + 1}
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-on-surface">
                        {obj.label.en}
                      </span>
                      {isKn && (
                        <span
                          lang="kn"
                          className="font-kn text-xs text-on-surface-variant"
                        >
                          {obj.label.kn}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* Right Sidebar: Character + CTA */}
          <aside className="lg:col-span-4 flex flex-col gap-4 lg:sticky lg:top-24">
            <div className="card-studio p-5 flex flex-col gap-4">
              <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                {UI_COPY.briefing.speakWith.en}
              </span>

              <div className="flex items-center gap-3.5">
                <div className="relative w-16 h-16 rounded-full overflow-hidden border border-outline-variant shrink-0 bg-surface-container-low">
                  <Image
                    src={scenario.avatarImage}
                    alt={`Portrait of ${scenario.characterName}`}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <h3 className="text-base font-bold text-on-surface">
                    {scenario.characterName}
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    {scenario.characterRole.en}
                  </p>
                  <p className="text-xs text-primary font-medium mt-0.5">
                    {scenario.characterMood.en}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-surface-container-low border border-outline-variant/70 p-3.5 flex items-start gap-2.5">
                <Mic
                  className="w-4 h-4 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-xs text-on-surface-variant leading-relaxed">
                  <strong className="block font-semibold text-on-surface">
                    {UI_COPY.briefing.micNoticeTitle.en}
                  </strong>
                  {UI_COPY.briefing.micNoticeBody.en}
                </div>
              </div>

              <Link
                href={`/practice/${scenario.id}`}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <span className={isKn ? "font-kn" : ""}>
                  {pickText(UI_COPY.briefing.startConversation, lang)}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
