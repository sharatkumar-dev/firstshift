import { LIMITS, TIMEOUTS_MS } from "@/lib/shared/constants";
import { ASSESSMENT_JSON_SCHEMA } from "@/lib/shared/schemas";
import type { Language, Scenario, Turn } from "@/lib/shared/types";
import { getServerConfig } from "../env";
import { AppError } from "../errors";
import { buildEvaluationMessages, buildRoleplayMessages } from "../prompts";
import type {
  EvalRawResult,
  RoleplayResult,
  SarvamAdapter,
  SttResult,
  TtsResult,
} from "./types";

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new AppError(
        504,
        "UPSTREAM_TIMEOUT",
        "Sarvam AI took too long to respond. Please try again.",
        true
      );
    }
    throw new AppError(
      503,
      "UPSTREAM_UNAVAILABLE",
      "Could not reach Sarvam AI right now. Please try again.",
      true
    );
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWithOneRetry(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const res = await fetchWithTimeout(url, init, timeoutMs);
  if (res.status === 429 || res.status >= 500) {
    const retryAfterHeader = res.headers.get("retry-after");
    const retryDelay = retryAfterHeader
      ? Math.min(2000, Math.max(300, Number(retryAfterHeader) * 1000 || 600))
      : 600;
    await new Promise((r) => setTimeout(r, retryDelay));
    return await fetchWithTimeout(url, init, timeoutMs);
  }
  return res;
}

function mapUpstreamStatus(status: number, context: string): AppError {
  if (status === 402) {
    return new AppError(
      503,
      "CREDITS_EXHAUSTED",
      "Sarvam API credits are currently exhausted.",
      false
    );
  }
  if (status === 429) {
    return new AppError(
      429,
      "UPSTREAM_RATE_LIMIT",
      "Too many requests right now. Please wait a moment and try again.",
      true
    );
  }
  if (status === 401 || status === 403) {
    return new AppError(
      503,
      "PROVIDER_AUTH_ERROR",
      `${context} is temporarily unavailable.`,
      false
    );
  }
  if (status >= 500) {
    return new AppError(
      503,
      "UPSTREAM_ERROR",
      `${context} failed temporarily. Please try again.`,
      true
    );
  }
  return new AppError(
    502,
    "UPSTREAM_BAD_RESPONSE",
    `${context} could not complete that request.`,
    true
  );
}

function clampCharacterReply(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= LIMITS.MAX_CHARACTER_REPLY_CHARS) {
    return cleaned;
  }
  // Cut cleanly at last sentence boundary inside limit rather than mid-word
  const slice = cleaned.slice(0, LIMITS.MAX_CHARACTER_REPLY_CHARS);
  const lastPeriod = Math.max(
    slice.lastIndexOf("."),
    slice.lastIndexOf("?"),
    slice.lastIndexOf("!")
  );
  if (lastPeriod > 40) {
    return slice.slice(0, lastPeriod + 1).trim();
  }
  return slice.trim();
}

export class LiveSarvamAdapter implements SarvamAdapter {
  readonly mode = "live" as const;

  private getKey(): string {
    const key = getServerConfig().sarvamApiKey;
    if (!key) {
      throw new AppError(
        503,
        "MISSING_API_KEY",
        "Sarvam API key is not configured on the server.",
        false
      );
    }
    return key;
  }

  async transcribeAudio(params: {
    file: Blob;
    filename: string;
    mimeType: string;
    estimatedSeconds: number;
  }): Promise<SttResult> {
    const cfg = getServerConfig();
    const form = new FormData();
    form.append("file", params.file, params.filename);
    form.append("model", cfg.sttModel);
    form.append("mode", "codemix");
    form.append("language_code", "unknown");

    const res = await fetchWithOneRetry(
      `${cfg.sarvamBaseUrl}/speech-to-text`,
      {
        method: "POST",
        headers: { "api-subscription-key": this.getKey() },
        body: form,
      },
      TIMEOUTS_MS.STT
    );

    if (!res.ok) {
      throw mapUpstreamStatus(res.status, "Speech transcription");
    }

    const data = (await res.json()) as {
      transcript?: string;
      language_code?: string;
      request_id?: string;
    };

    const transcript = (data.transcript || "").trim();
    if (!transcript) {
      throw new AppError(
        422,
        "EMPTY_TRANSCRIPT",
        "We could not hear clear speech. Please try recording again or type your reply.",
        true
      );
    }

    return {
      transcript,
      detectedLanguage: data.language_code || "unknown",
      requestId: data.request_id,
      estimatedSeconds: Math.min(
        LIMITS.PROVIDER_MAX_AUDIO_SECONDS,
        Math.max(1, params.estimatedSeconds)
      ),
    };
  }

  async generateRoleplayReply(params: {
    sessionId: string;
    scenario: Scenario;
    turns: Turn[];
    isFinalTurn: boolean;
  }): Promise<RoleplayResult> {
    const cfg = getServerConfig();
    const messages = buildRoleplayMessages(
      params.scenario,
      params.turns,
      params.isFinalTurn
    );

    const res = await fetchWithOneRetry(
      `${cfg.sarvamBaseUrl}/v2/chat/completions`,
      {
        method: "POST",
        headers: {
          "api-subscription-key": this.getKey(),
          "Content-Type": "application/json",
          "x-session-affinity": params.sessionId,
        },
        body: JSON.stringify({
          model: cfg.roleplayModel,
          stream: false,
          temperature: 0.6,
          max_tokens: 120,
          messages,
        }),
      },
      TIMEOUTS_MS.ROLEPLAY
    );

    if (!res.ok) {
      throw mapUpstreamStatus(res.status, "Character response");
    }

    const data = (await res.json()) as {
      id?: string;
      choices?: Array<{ message?: { content?: string }; finish_reason?: string }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const rawText = data.choices?.[0]?.message?.content?.trim() || "";
    if (!rawText) {
      throw new AppError(
        502,
        "EMPTY_MODEL_REPLY",
        "The character did not respond. Please try sending your reply again.",
        true
      );
    }

    return {
      replyText: clampCharacterReply(rawText),
      inputTokens: data.usage?.prompt_tokens || 0,
      outputTokens: data.usage?.completion_tokens || 0,
      requestId: data.id,
    };
  }

  async generateEvaluation(params: {
    scenario: Scenario;
    transcript: Turn[];
    coachingLanguage: Language;
    repairErrors?: string[];
  }): Promise<EvalRawResult> {
    const cfg = getServerConfig();
    const messages = buildEvaluationMessages(
      params.scenario,
      params.transcript,
      params.coachingLanguage,
      params.repairErrors
    );

    const makeBody = (useStrictSchema: boolean) =>
      JSON.stringify({
        model: cfg.evaluatorModel,
        stream: false,
        temperature: 0.2,
        reasoning_effort: "none",
        max_tokens: 1800,
        response_format: useStrictSchema
          ? {
              type: "json_schema",
              json_schema: {
                name: "firstshift_assessment",
                strict: true,
                schema: ASSESSMENT_JSON_SCHEMA,
              },
            }
          : { type: "json_object" },
        messages,
      });

    let res = await fetchWithTimeout(
      `${cfg.sarvamBaseUrl}/v2/chat/completions`,
      {
        method: "POST",
        headers: {
          "api-subscription-key": this.getKey(),
          "Content-Type": "application/json",
        },
        body: makeBody(true),
      },
      TIMEOUTS_MS.EVALUATE
    );

    if (res.status === 400) {
      // Fallback to documented json_object mode if strict schema rejected
      res = await fetchWithTimeout(
        `${cfg.sarvamBaseUrl}/v2/chat/completions`,
        {
          method: "POST",
          headers: {
            "api-subscription-key": this.getKey(),
            "Content-Type": "application/json",
          },
          body: makeBody(false),
        },
        TIMEOUTS_MS.EVALUATE
      );
    }

    if (!res.ok) {
      throw mapUpstreamStatus(res.status, "Coaching evaluation");
    }

    const data = (await res.json()) as {
      id?: string;
      choices?: Array<{ message?: { content?: string }; finish_reason?: string }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const content = data.choices?.[0]?.message?.content?.trim() || "";
    if (!content) {
      throw new AppError(
        502,
        "EMPTY_EVALUATION",
        "Evaluation could not be generated. Please try again.",
        true
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = null;
    }

    return {
      rawJson: parsed,
      inputTokens: data.usage?.prompt_tokens || 0,
      outputTokens: data.usage?.completion_tokens || 0,
      requestId: data.id,
    };
  }

  async synthesizeSpeech(params: {
    text: string;
    languageCode: Language;
  }): Promise<TtsResult> {
    const cfg = getServerConfig();
    const speaker =
      params.languageCode === "kn-IN" ? cfg.knVoice : cfg.enVoice;
    const boundedText = params.text.trim().slice(0, LIMITS.MAX_SPOKEN_SUMMARY_CHARS);

    const res = await fetchWithOneRetry(
      `${cfg.sarvamBaseUrl}/text-to-speech`,
      {
        method: "POST",
        headers: {
          "api-subscription-key": this.getKey(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: boundedText,
          language_code: params.languageCode,
          model: cfg.ttsModel,
          speaker,
          output_audio_codec: "mp3",
          pace: 1.0,
        }),
      },
      TIMEOUTS_MS.TTS
    );

    if (!res.ok) {
      throw mapUpstreamStatus(res.status, "Audio synthesis");
    }

    const data = (await res.json()) as { audios?: string[] };
    const b64 = data.audios?.[0];
    if (!b64) {
      throw new AppError(
        502,
        "EMPTY_AUDIO",
        "Audio could not be generated. You can continue reading the text.",
        true
      );
    }

    return {
      audioBuffer: Buffer.from(b64, "base64"),
      contentType: "audio/mpeg",
      charCount: boundedText.length,
    };
  }
}
