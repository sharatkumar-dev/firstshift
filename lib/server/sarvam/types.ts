import type { Language, Scenario, Turn } from "@/lib/shared/types";

export type SttResult = {
  transcript: string;
  detectedLanguage: string;
  requestId?: string;
  estimatedSeconds: number;
};

export type RoleplayResult = {
  replyText: string;
  inputTokens: number;
  outputTokens: number;
  requestId?: string;
};

export type EvalRawResult = {
  rawJson: unknown;
  inputTokens: number;
  outputTokens: number;
  requestId?: string;
};

export type TtsResult = {
  audioBuffer: Buffer;
  contentType: string;
  charCount: number;
};

export interface SarvamAdapter {
  readonly mode: "live" | "mock";
  transcribeAudio(params: {
    file: Blob;
    filename: string;
    mimeType: string;
    estimatedSeconds: number;
  }): Promise<SttResult>;
  generateRoleplayReply(params: {
    sessionId: string;
    scenario: Scenario;
    turns: Turn[];
    isFinalTurn: boolean;
  }): Promise<RoleplayResult>;
  generateEvaluation(params: {
    scenario: Scenario;
    transcript: Turn[];
    coachingLanguage: Language;
    repairErrors?: string[];
  }): Promise<EvalRawResult>;
  synthesizeSpeech(params: {
    text: string;
    languageCode: Language;
  }): Promise<TtsResult>;
}
