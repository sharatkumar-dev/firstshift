"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Mic,
  Repeat2,
  ShieldCheck,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { usePreferences } from "@/components/shared/PreferencesProvider";
import { UI_COPY, pickText } from "@/lib/i18n";

export default function LandingPage() {
  const { preferences, setCoachingLanguage, acceptPrivacyNotice } =
    usePreferences();
  const lang = preferences.coachingLanguage;
  const isKn = lang === "kn-IN";

  const stepIcons = [BookOpen, Mic, CheckCircle2, Repeat2];

  return (
    <div className="min-h-dvh flex flex-col bg-surface">
      <SiteHeader variant="landing" />

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-[1280px] mx-auto px-5 md:px-8 pt-8 pb-12 md:pt-14 md:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col gap-5">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-lg bg-primary-container border border-outline-variant text-primary text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className={isKn ? "font-kn" : ""}>
                  {pickText(UI_COPY.landing.badge, lang)}
                </span>
              </div>

              <h1 className="text-[32px] md:text-[44px] leading-[1.16] tracking-[-0.025em] font-bold text-on-surface text-balance">
                {UI_COPY.landing.headline.en}
              </h1>

              <p className="text-base text-on-surface-variant leading-relaxed max-w-xl">
                {UI_COPY.landing.subheadline.en}
              </p>

              <p
                lang="kn"
                className="font-kn text-[15px] leading-relaxed text-on-surface max-w-xl"
              >
                {UI_COPY.landing.subheadline.kn}
              </p>

              {/* Coaching Language Selector */}
              <div className="flex flex-col gap-2.5 pt-1">
                <p
                  className={`text-sm font-semibold text-on-surface ${
                    isKn ? "font-kn" : ""
                  }`}
                >
                  {pickText(UI_COPY.landing.chooseLanguage, lang)}
                </p>
                <div className="grid grid-cols-2 gap-3 max-w-lg">
                  <button
                    type="button"
                    onClick={() => setCoachingLanguage("en-IN")}
                    aria-pressed={!isKn}
                    className={`text-left rounded-xl p-3.5 border transition-colors min-h-[64px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      !isKn
                        ? "bg-primary-container border-primary"
                        : "bg-surface-container-lowest border-outline-variant hover:border-primary-bright"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-on-surface">
                        English
                      </span>
                      {!isKn && (
                        <CheckCircle2
                          className="w-4 h-4 text-primary shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span className="block text-xs text-on-surface-variant mt-0.5">
                      {UI_COPY.landing.englishSub.en}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCoachingLanguage("kn-IN")}
                    aria-pressed={isKn}
                    className={`text-left rounded-xl p-3.5 border transition-colors min-h-[64px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isKn
                        ? "bg-primary-container border-primary"
                        : "bg-surface-container-lowest border-outline-variant hover:border-primary-bright"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        lang="kn"
                        className="font-kn text-sm font-bold text-on-surface"
                      >
                        ಕನ್ನಡ (Kannada)
                      </span>
                      {isKn && (
                        <CheckCircle2
                          className="w-4 h-4 text-primary shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span className="block text-xs text-on-surface-variant mt-0.5">
                      {UI_COPY.landing.kannadaSub.en}
                    </span>
                  </button>
                </div>
              </div>

              {/* Primary CTA */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <Link
                  href="/scenarios"
                  onClick={acceptPrivacyNotice}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <span className={isKn ? "font-kn" : ""}>
                    {pickText(UI_COPY.landing.cta, lang)}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
                <span
                  className={`text-xs text-on-surface-variant ${
                    isKn ? "font-kn" : ""
                  }`}
                >
                  {pickText(UI_COPY.landing.meta, lang)}
                </span>
              </div>

              {/* Privacy & AI Notice */}
              <div className="rounded-xl bg-primary-container/70 border border-outline-variant p-3.5 flex items-start gap-2.5 max-w-xl">
                <ShieldCheck
                  className="w-4 h-4 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p
                  className={`text-xs leading-relaxed text-on-surface-variant ${
                    isKn ? "font-kn" : ""
                  }`}
                >
                  <strong className="font-semibold text-on-surface">
                    {pickText(UI_COPY.landing.privacyTitle, lang)}
                  </strong>{" "}
                  {pickText(UI_COPY.landing.privacyBody, lang)}
                </p>
              </div>
            </div>

            {/* Hero Image */}
            <div className="lg:col-span-6">
              <div className="card-studio overflow-hidden p-2">
                <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-surface-container-low">
                  <Image
                    src="/images/landing-hero.jpg"
                    alt="A young Indian retail associate speaking warmly with a customer at a store counter"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
                <div className="px-3 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-on-surface">
                    <span
                      className="w-2 h-2 rounded-full bg-accent"
                      aria-hidden="true"
                    />
                    Speak at your own pace
                  </span>
                  <span>Review and edit your transcript before sending</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="border-t border-outline-variant bg-surface-container-lowest">
          <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-12 md:py-16">
            <div className="max-w-2xl mb-8">
              <h2
                className={`text-2xl md:text-[28px] font-bold tracking-tight text-on-surface ${
                  isKn ? "font-kn" : ""
                }`}
              >
                {pickText(UI_COPY.landing.howTitle, lang)}
              </h2>
              <p
                className={`text-sm md:text-base text-on-surface-variant mt-2 ${
                  isKn ? "font-kn" : ""
                }`}
              >
                {pickText(UI_COPY.landing.howSubtitle, lang)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {UI_COPY.landing.steps.map((step, idx) => {
                const Icon = stepIcons[idx]!;
                return (
                  <article
                    key={step.title.en}
                    className="rounded-2xl bg-surface border border-outline-variant p-5 flex flex-col gap-3"
                  >
                    <div className="w-9 h-9 rounded-lg bg-primary-container text-primary flex items-center justify-center">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <h3
                      className={`text-base font-bold text-on-surface ${
                        isKn ? "font-kn" : ""
                      }`}
                    >
                      {pickText(step.title, lang)}
                    </h3>
                    <p
                      className={`text-sm text-on-surface-variant leading-relaxed ${
                        isKn ? "font-kn" : ""
                      }`}
                    >
                      {pickText(step.body, lang)}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-outline-variant bg-surface py-5">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-on-surface-variant">
          <span>
            FirstShift · Workplace Communication Studio · Powered by Sarvam AI
          </span>
          <Link
            href="/progress"
            className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            View local progress &amp; settings
          </Link>
        </div>
      </footer>
    </div>
  );
}
