import type { Language } from "@/lib/shared/types";

export const UI_COPY = {
  brand: "FirstShift",
  nav: {
    scenarios: { en: "Scenarios", kn: "ಸನ್ನಿವೇಶಗಳು" },
    progress: { en: "Progress", kn: "ಪ್ರಗತಿ" },
    progressSettings: {
      en: "Progress & Settings",
      kn: "ಪ್ರಗತಿ ಮತ್ತು ಸೆಟ್ಟಿಂಗ್ಸ್",
    },
    allScenarios: { en: "All Scenarios", kn: "ಎಲ್ಲಾ ಸನ್ನಿವೇಶಗಳು" },
    briefing: { en: "Briefing", kn: "ಮಾಹಿತಿ" },
  },
  mockBanner: {
    en: "Simulated mode — using mock responses (0 Sarvam credits spent).",
    kn: "ಸಿಮ್ಯುಲೇಟೆಡ್ ಮೋಡ್ — ಪರೀಕ್ಷಾ ಉತ್ತರಗಳು ಬಳಕೆಯಾಗುತ್ತಿವೆ (0 ಕ್ರೆಡಿಟ್ಸ್).",
  },
  landing: {
    badge: {
      en: "Voice-first workplace practice studio",
      kn: "ಧ್ವನಿ-ಆಧಾರಿತ ಕೆಲಸದ ಅಭ್ಯಾಸ ಸ್ಟುಡಿಯೋ",
    },
    headline: {
      en: "Your first day shouldn't be your first practice.",
      kn: "Your first day shouldn't be your first practice.",
    },
    subheadline: {
      en: "Practise in the language your job requires. Learn in the language you understand. Role-play real retail conversations in English, with supportive coaching in Kannada or English.",
      kn: "ನಿಮ್ಮ ಕೆಲಸಕ್ಕೆ ಅಗತ್ಯವಿರುವ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಅಭ್ಯಾಸ ಮಾಡಿ. ನಿಮಗೆ ಅರ್ಥವಾಗುವ ಕನ್ನಡದಲ್ಲಿ ಮಾರ್ಗದರ್ಶನ ಪಡೆಯಿರಿ.",
    },
    chooseLanguage: {
      en: "Choose your coaching language",
      kn: "ನಿಮ್ಮ ಮಾರ್ಗದರ್ಶನ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    },
    englishSub: {
      en: "Simple English coaching",
      kn: "ಸರಳ ಇಂಗ್ಲಿಷ್ ಮಾರ್ಗದರ್ಶನ",
    },
    kannadaSub: {
      en: "Coaching in Kannada",
      kn: "ಕನ್ನಡದಲ್ಲಿ ಮಾರ್ಗದರ್ಶನ",
    },
    cta: { en: "Start Practising", kn: "ಅಭ್ಯಾಸ ಪ್ರಾರಂಭಿಸಿ" },
    meta: {
      en: "No signup or login required · 3–5 min scenarios",
      kn: "ಸೈನ್‌ಅಪ್ ಅಥವಾ ಲಾಗಿನ್ ಅಗತ್ಯವಿಲ್ಲ · 3–5 ನಿಮಿಷದ ಸನ್ನಿವೇಶಗಳು",
    },
    privacyTitle: { en: "Privacy & AI notice:", kn: "ಗೌಪ್ಯತೆ ಮತ್ತು AI ಸೂಚನೆ:" },
    privacyBody: {
      en: "Submitted speech and text replies are processed by Sarvam AI to transcribe your reply, generate the character's response, and provide coaching. Please avoid sharing personal contact details or IDs. Your practice history stays on this device.",
      kn: "ನೀವು ಕಳುಹಿಸುವ ಧ್ವನಿ ಮತ್ತು ಪಠ್ಯವನ್ನು ಉತ್ತರ ತಯಾರಿಸಲು ಮತ್ತು ಮಾರ್ಗದರ್ಶನ ನೀಡಲು Sarvam AI ಸಂಸ್ಕರಿಸುತ್ತದೆ. ವೈಯಕ್ತಿಕ ಫೋನ್ ಸಂಖ್ಯೆ ಅಥವಾ ID ಹಂಚಿಕೊಳ್ಳಬೇಡಿ. ನಿಮ್ಮ ಅಭ್ಯಾಸದ ಇತಿಹಾಸ ಈ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತದೆ.",
    },
    howTitle: { en: "How FirstShift works", kn: "FirstShift ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ" },
    howSubtitle: {
      en: "A calm, repeatable four-step loop built around real job goals—not accent policing or grammar tests.",
      kn: "ಉಚ್ಚಾರಣೆ ಅಥವಾ ವ್ಯಾಕರಣ ಪರೀಕ್ಷೆಯಲ್ಲ—ನಿಜವಾದ ಕೆಲಸದ ಗುರಿಗಳ ಸುತ್ತ ರೂಪಿಸಿದ ನಾಲ್ಕು ಸರಳ ಹಂತಗಳು.",
    },
    steps: [
      {
        title: { en: "1. Prepare", kn: "1. ತಯಾರಿ" },
        body: {
          en: "Read the workplace briefing, who you are speaking with, and four clear communication objectives.",
          kn: "ಸನ್ನಿವೇಶ, ಯಾರೊಂದಿಗೆ ಮಾತನಾಡುತ್ತಿದ್ದೀರಿ ಮತ್ತು ನಾಲ್ಕು ಸ್ಪಷ್ಟ ಗುರಿಗಳನ್ನು ಓದಿ.",
        },
      },
      {
        title: { en: "2. Practise", kn: "2. ಅಭ್ಯಾಸ" },
        body: {
          en: "Respond in English by voice or text across up to six turns with an adaptive workplace character.",
          kn: "ಆರು ಹಂತಗಳವರೆಗೆ ಧ್ವನಿ ಅಥವಾ ಪಠ್ಯದ ಮೂಲಕ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಉತ್ತರಿಸಿ.",
        },
      },
      {
        title: { en: "3. Learn", kn: "3. ಕಲಿಕೆ" },
        body: {
          en: "Get evidence-based coaching on each objective, useful English phrases, and clear Kannada or English tips.",
          kn: "ಪ್ರತಿ ಗುರಿಗೂ ಸಾಕ್ಷ್ಯ-ಆಧಾರಿತ ಮಾರ್ಗದರ್ಶನ ಮತ್ತು ಉಪಯುಕ್ತ ಇಂಗ್ಲಿಷ್ ವಾಕ್ಯಗಳನ್ನು ಪಡೆಯಿರಿ.",
        },
      },
      {
        title: { en: "4. Retry", kn: "4. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ" },
        body: {
          en: "Repeat the same scenario and compare before-and-after results to see real progress.",
          kn: "ಅದೇ ಸನ್ನಿವೇಶವನ್ನು ಮತ್ತೆ ಅಭ್ಯಾಸ ಮಾಡಿ ಮೊದಲು ಮತ್ತು ನಂತರದ ಫಲಿತಾಂಶ ಹೋಲಿಸಿ.",
        },
      },
    ],
  },
  library: {
    title: { en: "Scenario library", kn: "ಸನ್ನಿವೇಶಗಳ ಪಟ್ಟಿ" },
    subtitle: {
      en: "Choose a workplace conversation to rehearse in English.",
      kn: "ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಅಭ್ಯಾಸ ಮಾಡಲು ಒಂದು ಕೆಲಸದ ಸನ್ನಿವೇಶ ಆಯ್ಕೆಮಾಡಿ.",
    },
    coachingLabel: {
      en: "Coaching language:",
      kn: "ಮಾರ್ಗದರ್ಶನ ಭಾಷೆ:",
    },
    firstTimeTitle: {
      en: 'New here? Start with "Helping a customer"',
      kn: 'ಹೊಸಬರಾ? "ಗ್ರಾಹಕರಿಗೆ ಸಹಾಯ ಮಾಡುವುದು" ಇಂದ ಪ್ರಾರಂಭಿಸಿ',
    },
    firstTimeBody: {
      en: "Each scenario takes 3–5 minutes. You can speak in English or type if you prefer.",
      kn: "ಪ್ರತಿ ಸನ್ನಿವೇಶಕ್ಕೆ 3–5 ನಿಮಿಷ ಬೇಕಾಗುತ್ತದೆ. ನೀವು ಮಾತನಾಡಬಹುದು ಅಥವಾ ಟೈಪ್ ಮಾಡಬಹುದು.",
    },
    startBeginner: {
      en: "Start Beginner Scenario",
      kn: "ಪ್ರಾರಂಭಿಕ ಸನ್ನಿವೇಶ ಆರಂಭಿಸಿ",
    },
    viewHistory: { en: "View History", kn: "ಇತಿಹಾಸ ನೋಡಿ" },
    openBriefing: { en: "Open Briefing", kn: "ಮಾಹಿತಿ ತೆರೆಯಿರಿ" },
    notStarted: { en: "Not started yet", kn: "ಇನ್ನೂ ಪ್ರಾರಂಭಿಸಿಲ್ಲ" },
    recommended: { en: "Recommended first", kn: "ಮೊದಲು ಸೂಕ್ತ" },
    completed: { en: "Completed", kn: "ಪೂರ್ಣಗೊಂಡಿದೆ" },
    objectivesCount: { en: "4 objectives", kn: "4 ಗುರಿಗಳು" },
  },
  briefing: {
    situation: { en: "The situation", kn: "ಸನ್ನಿವೇಶ" },
    setting: { en: "Workplace setting", kn: "ಕೆಲಸದ ಸ್ಥಳ" },
    yourRole: { en: "Your role", kn: "ನಿಮ್ಮ ಪಾತ್ರ" },
    roleNote: {
      en: "Speak in polite, clear English",
      kn: "ವಿನಮ್ರ ಮತ್ತು ಸ್ಪಷ್ಟ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ",
    },
    objectivesTitle: {
      en: "Four objectives to complete",
      kn: "ಪೂರ್ಣಗೊಳಿಸಬೇಕಾದ ನಾಲ್ಕು ಗುರಿಗಳು",
    },
    objectivesNote: {
      en: "Your coaching report will check how clearly you achieve these four goals—not your accent.",
      kn: "ನಿಮ್ಮ ಉಚ್ಚಾರಣೆಯನ್ನು ಅಲ್ಲ, ಈ ನಾಲ್ಕು ಗುರಿಗಳನ್ನು ನೀವು ಹೇಗೆ ಸಾಧಿಸಿದ್ದೀರಿ ಎಂದು ಮಾರ್ಗದರ್ಶನ ನೀಡಲಾಗುತ್ತದೆ.",
    },
    speakWith: { en: "You will speak with", kn: "ನೀವು ಮಾತನಾಡುವವರು" },
    micNoticeTitle: {
      en: "Voice & text both supported",
      kn: "ಧ್ವನಿ ಮತ್ತು ಪಠ್ಯ ಎರಡೂ ಲಭ್ಯ",
    },
    micNoticeBody: {
      en: "We ask for microphone permission only when you tap Record. Prefer typing or in a noisy room? You can type every reply instead.",
      kn: "ನೀವು ರೆಕಾರ್ಡ್ ಬಟನ್ ಒತ್ತಿದಾಗ ಮಾತ್ರ ಮೈಕ್ ಅನುಮತಿ ಕೇಳಲಾಗುತ್ತದೆ. ಟೈಪ್ ಮಾಡಲೂ ಅವಕಾಶವಿದೆ.",
    },
    startConversation: { en: "Start Conversation", kn: "ಸಂಭಾಷಣೆ ಪ್ರಾರಂಭಿಸಿ" },
  },
  common: {
    english: "English",
    kannada: "ಕನ್ನಡ",
    kannadaFull: "ಕನ್ನಡ (Kannada)",
    loading: { en: "Loading...", kn: "ಲೋಡ್ ಆಗುತ್ತಿದೆ..." },
    cancel: { en: "Cancel", kn: "ರದ್ದುಮಾಡಿ" },
    retry: { en: "Try Again", kn: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ" },
    backToLibrary: { en: "Back to Library", kn: "ಪಟ್ಟಿಗೆ ಹಿಂತಿರುಗಿ" },
  },
} as const;

export function pickText(
  text: { en: string; kn: string },
  lang: Language
): string {
  return lang === "kn-IN" ? text.kn : text.en;
}
