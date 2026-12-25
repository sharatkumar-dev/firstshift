export type Language = "en-IN" | "kn-IN";

export type ScenarioId =
  | "help-customer"
  | "unhappy-customer"
  | "talk-supervisor";

export type LocalizedText = {
  en: string;
  kn: string;
};

export type Objective = {
  id: string;
  label: LocalizedText;
  criteria: string;
};

export type Scenario = {
  id: ScenarioId;
  version: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  durationLabel: LocalizedText;
  title: LocalizedText;
  shortDescription: LocalizedText;
  setting: LocalizedText;
  settingMeta: LocalizedText;
  characterName: string;
  characterRole: LocalizedText;
  characterMood: LocalizedText;
  learnerRole: LocalizedText;
  situation: LocalizedText;
  image: string;
  avatarImage: string;
  imageAlt: string;
  fixedFacts: string[];
  openingLine: string;
  openingAudioPath?: string;
  recommendedFirst?: boolean;
  objectives: [Objective, Objective, Objective, Objective];
};

export type Turn = {
  id: string;
  speaker: "learner" | "character";
  text: string;
  inputType: "voice" | "text" | "system";
  createdAt: string;
};

export type SessionStatus = "active" | "ending" | "assessed" | "abandoned";

export type ActiveSession = {
  id: string;
  ownerId: string;
  creationId: string;
  scenarioId: ScenarioId;
  rubricVersion: string;
  coachingLanguage: Language;
  status: SessionStatus;
  revision: number;
  learnerTurns: number;
  turns: Turn[];
  assessment?: Assessment;
  createdAt: string;
  expiresAt: string;
  mode: "live" | "mock";
  counters: {
    sttCalls: number;
    roleplayCalls: number;
    evalCalls: number;
    ttsCalls: number;
    ttsChars: number;
  };
};

export type ObjectiveEvidence = {
  turnId: string;
  quote: string;
};

export type ObjectiveResult = {
  objectiveId: string;
  score: 0 | 1 | 2;
  evidence: ObjectiveEvidence[];
  explanation: string;
};

export type ImprovementItem = {
  advice: string;
  englishExample: string;
  explanation: string;
};

export type ModelAssessment = {
  objectives: ObjectiveResult[];
  strengths: string[];
  improvements: ImprovementItem[];
  spokenSummary: string;
};

export type Assessment = ModelAssessment & {
  attemptId: string;
  scenarioId: ScenarioId;
  rubricVersion: string;
  coachingLanguage: Language;
  totalPoints: number;
  totalPercent: number;
  transcript: Turn[];
  finishedAt: string;
  mode: "live" | "mock";
  previousAttemptId?: string;
};

export type LocalPreferences = {
  version: number;
  coachingLanguage: Language;
  privacyNoticeAccepted: boolean;
  voiceNoticeAccepted: boolean;
};

export type LocalHistoryState = {
  version: number;
  attempts: Assessment[];
  activeSessionIds: string[];
};

export type PracticePhase =
  | "initializing"
  | "ready"
  | "recording"
  | "transcribing"
  | "review"
  | "thinking"
  | "playing"
  | "ready_to_evaluate"
  | "evaluating"
  | "completed"
  | "mic_denied"
  | "recoverable_error"
  | "abandoned";

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    retryable: boolean;
  };
};
