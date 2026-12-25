"use client";

import { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import { UI_COPY, pickText } from "@/lib/i18n";
import { usePreferences } from "./PreferencesProvider";

export function MockModeBanner() {
  const { preferences } = usePreferences();
  const [isMock, setIsMock] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { mode?: string } | null) => {
        if (active && data?.mode === "mock") {
          setIsMock(true);
        }
      })
      .catch(() => {
        // Ignore silent health probe failures
      });
    return () => {
      active = false;
    };
  }, []);

  if (!isMock) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-warning-container border-b border-warning/30 text-on-warning-container px-4 py-1.5 text-center text-xs font-medium"
    >
      <div className="max-w-[1280px] mx-auto inline-flex items-center justify-center gap-1.5">
        <FlaskConical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className={preferences.coachingLanguage === "kn-IN" ? "font-kn" : ""}>
          {pickText(UI_COPY.mockBanner, preferences.coachingLanguage)}
        </span>
      </div>
    </div>
  );
}
