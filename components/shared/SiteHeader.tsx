"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3 } from "lucide-react";
import { UI_COPY, pickText } from "@/lib/i18n";
import { usePreferences } from "./PreferencesProvider";

export function FirstShiftLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="28" height="28" rx="8" fill="var(--secondary)" />
      <path
        d="M8 10.5C8 9.11929 9.11929 8 10.5 8H17.5C18.8807 8 20 9.11929 20 10.5V15.5C20 16.8807 18.8807 18 17.5 18H12.5L8.5 21V18C8.22386 18 8 17.7761 8 17.5V10.5Z"
        fill="var(--primary)"
      />
      <rect x="11" y="11.5" width="6" height="1.8" rx="0.9" fill="var(--on-primary)" />
      <rect x="11" y="14.5" width="3.8" height="1.8" rx="0.9" fill="var(--accent)" />
    </svg>
  );
}

export function LanguagePill({ compact = false }: { compact?: boolean }) {
  const { preferences, setCoachingLanguage } = usePreferences();
  const isKn = preferences.coachingLanguage === "kn-IN";

  return (
    <div
      role="group"
      aria-label="Coaching language"
      className="inline-flex items-center rounded-full bg-surface-container-low border border-outline-variant p-0.5"
    >
      <button
        type="button"
        onClick={() => setCoachingLanguage("en-IN")}
        aria-pressed={!isKn}
        className={`rounded-full font-semibold transition-colors min-h-[40px] md:min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 ${
          compact ? "px-3 text-xs" : "px-3.5 text-xs"
        } ${
          !isKn
            ? "bg-primary text-on-primary"
            : "text-on-surface-variant hover:text-on-surface"
        }`}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => setCoachingLanguage("kn-IN")}
        aria-pressed={isKn}
        lang="kn"
        className={`rounded-full font-kn font-semibold transition-colors min-h-[40px] md:min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 ${
          compact ? "px-3 text-xs" : "px-3.5 text-xs"
        } ${
          isKn
            ? "bg-primary text-on-primary"
            : "text-on-surface-variant hover:text-on-surface"
        }`}
      >
        ಕನ್ನಡ
      </button>
    </div>
  );
}

export function SiteHeader({
  variant = "app",
}: {
  variant?: "landing" | "app";
}) {
  const pathname = usePathname();
  const { preferences } = usePreferences();
  const lang = preferences.coachingLanguage;

  if (variant === "landing") {
    return (
      <header className="w-full border-b border-outline-variant bg-surface-container-lowest">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-bold text-lg text-on-surface tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
          >
            <FirstShiftLogo />
            <span>FirstShift</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <LanguagePill compact />
            <Link
              href="/scenarios"
              className="hidden sm:inline-flex items-center justify-center min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              {pickText(UI_COPY.landing.cta, lang)}
            </Link>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="w-full border-b border-outline-variant bg-surface-container-lowest sticky top-0 z-30">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-bold text-lg text-on-surface tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
          >
            <FirstShiftLogo />
            <span>FirstShift</span>
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
            <Link
              href="/scenarios"
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                pathname.startsWith("/scenarios") || pathname.startsWith("/practice")
                  ? "bg-primary-container text-primary"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
              }`}
            >
              {pickText(UI_COPY.nav.scenarios, lang)}
            </Link>
            <Link
              href="/progress"
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                pathname === "/progress"
                  ? "bg-primary-container text-primary"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
              }`}
            >
              {pickText(UI_COPY.nav.progress, lang)}
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <LanguagePill compact />
          <Link
            href="/progress"
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-sm font-semibold text-on-surface hover:bg-surface-container-low transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={pickText(UI_COPY.nav.progressSettings, lang)}
          >
            <BarChart3 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">
              {pickText(UI_COPY.nav.progressSettings, lang)}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
