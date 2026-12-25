import type { Language, Scenario, Turn } from "@/lib/shared/types";
import type {
  EvalRawResult,
  RoleplayResult,
  SarvamAdapter,
  SttResult,
  TtsResult,
} from "./types";

/**
 * Generates a tiny valid silent MP3 frame buffer for mock-mode audio playback
 * so HTMLAudioElement handles replay cleanly without hitting Sarvam APIs.
 */
function createMockSilentMp3(): Buffer {
  // Minimal valid MPEG-1 Layer 3 silent frame header repeated briefly
  const frame = Buffer.from([
    0xff, 0xfb, 0x90, 0x64, 0x00, 0x0f, 0xf0, 0x00, 0x00, 0x69, 0x00, 0x00,
    0x00, 0x08, 0x00, 0x00, 0x0d, 0x20, 0x00, 0x00, 0x01, 0x00, 0x00, 0x01,
    0xa4, 0x00, 0x00, 0x00, 0x20, 0x00, 0x00, 0x34, 0x80, 0x00, 0x00, 0x04,
  ]);
  return Buffer.concat([frame, frame, frame, frame]);
}

function getMockCharacterReply(
  scenario: Scenario,
  learnerTurnsCount: number,
  isFinalTurn: boolean
): string {
  if (isFinalTurn) {
    if (scenario.id === "help-customer") {
      return "Great, thanks for the clear suggestion! I will take the ₹399 wired earphones.";
    }
    if (scenario.id === "unhappy-customer") {
      return "Okay, thank you for explaining the supervisor policy clearly. I will wait here.";
    }
    return "Thanks for reporting that clearly. Please check the backroom and update me in five minutes.";
  }

  const repliesByScenario: Record<Scenario["id"], string[]> = {
    "help-customer": [
      "I need wired earphones for daily calls and commuting. My budget is ₹500.",
      "Oh nice, ₹399 fits my budget well. Are they okay for everyday use?",
      "Thank you, that sounds good. What should I do next to buy them?",
      "Is there anything else I should know before going to the billing counter?",
    ],
    "unhappy-customer": [
      "Yes, I bought it yesterday and here is my receipt. Why can't you refund it right now?",
      "I understand it needs a supervisor check, but how long will that take?",
      "Okay, please call your supervisor quickly. I am in a bit of a hurry.",
      "Alright, thank you for being calm and helping me check the next step.",
    ],
    "talk-supervisor": [
      "Which shelf is empty, and do we know how many units are left in the backroom?",
      "Good that you did not guess. What do you suggest we do before the rush starts?",
      "Okay, go check the stockroom and tell me the exact count before putting anything out.",
      "Got it. Come back to me at the front counter once you finish checking.",
    ],
  };

  const list = repliesByScenario[scenario.id];
  return list[Math.min(Math.max(0, learnerTurnsCount - 1), list.length - 1)]!;
}

function scoreLearnerEvidenceMock(
  scenario: Scenario,
  transcript: Turn[],
  coachingLanguage: Language
): EvalRawResult {
  const learnerTurns = transcript.filter((t) => t.speaker === "learner");
  const joinedAll = learnerTurns.map((t) => t.text.toLowerCase()).join(" ");

  const keywordSets: Record<string, string[][]> = {
    "help-greet": [["hello", "hi", "welcome", "good morning", "good afternoon", "good evening"], ["help", "assist", "looking for"]],
    "help-clarify": [["budget", "price", "how much"], ["use", "wired", "daily", "call", "music", "looking for"]],
    "help-recommend": [["399"], ["wired", "earphone", "option", "suggest", "recommend", "budget"]],
    "help-confirm": [["proceed", "buy", "take", "billing", "counter", "anything else", "else"], ["help", "today", "good", "would you like"]],

    "unhappy-ack": [["sorry", "apolog", "understand", "frustrat", "inconvenience", "calm"]],
    "unhappy-info": [["receipt", "bill"], ["item", "product", "issue", "faulty", "check", "see"]],
    "unhappy-policy": [["supervisor", "manager"], ["policy", "authoriz", "approv", "refund", "exchange", "rule"]],
    "unhappy-expect": [["wait", "call", "minute", "check with", "next step"], ["understand", "okay", "alright", "fine", "clear", "please"]],

    "sup-report": [["empty", "shelf", "out of stock", "nothing on"]],
    "sup-facts": [["not verified", "haven't checked", "have not checked", "don't know", "not sure", "unsure", "stockroom", "backroom"]],
    "sup-suggest": [["check", "backroom", "stockroom", "should i", "guidance", "suggest", "would you like"]],
    "sup-confirm": [["confirm", "update", "report back", "minute", "i will", "got it", "okay"]],
  };

  const objectives = scenario.objectives.map((obj) => {
    const groups = keywordSets[obj.id] || [["hello"]];
    let matchedGroups = 0;
    const evidence: Array<{ turnId: string; quote: string }> = [];

    for (const group of groups) {
      const hitTurn = learnerTurns.find((t) =>
        group.some((kw) => t.text.toLowerCase().includes(kw))
      );
      if (hitTurn) {
        matchedGroups += 1;
        if (evidence.length === 0) {
          const full = hitTurn.text.trim();
          const maxLen = 120;
          const snippet =
            full.length <= maxLen
              ? full
              : full.slice(0, full.lastIndexOf(" ", maxLen) > 40 ? full.lastIndexOf(" ", maxLen) : maxLen).trim();
          evidence.push({ turnId: hitTurn.id, quote: snippet });
        }
      }
    }

    const ratio = groups.length > 0 ? matchedGroups / groups.length : 0;
    const score: 0 | 1 | 2 =
      evidence.length === 0 ? 0 : ratio >= 0.99 ? 2 : 1;

    const explanation =
      coachingLanguage === "kn-IN"
        ? score === 2
          ? "ನೀವು ಈ ಗುರಿಯನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಸಾಧಿಸಿದ್ದೀರಿ. (ಸಿಮ್ಯುಲೇಟೆಡ್ ಮಾರ್ಗದರ್ಶನ)"
          : score === 1
            ? "ಒಳ್ಳೆಯ ಪ್ರಯತ್ನ! ಇನ್ನೂ ಸ್ವಲ್ಪ ಸ್ಪಷ್ಟ ಮಾಹಿತಿ ಸೇರಿಸಿದರೆ ಪೂರ್ಣ ಅಂಕ ಸಿಗುತ್ತದೆ. (ಸಿಮ್ಯುಲೇಟೆಡ್ ಮಾರ್ಗದರ್ಶನ)"
            : "ಈ ಅಂಶ ನಿಮ್ಮ ಉತ್ತರದಲ್ಲಿ ಕಂಡುಬರಲಿಲ್ಲ. ಮುಂದಿನ ಪ್ರಯತ್ನದಲ್ಲಿ ಇದನ್ನು ಸೇರಿಸಿ. (ಸಿಮ್ಯುಲೇಟೆಡ್ ಮಾರ್ಗದರ್ಶನ)"
        : score === 2
          ? "You demonstrated this objective clearly in your reply. (Simulated feedback)"
          : score === 1
            ? "Good partial attempt—adding one more clear detail will make this complete. (Simulated feedback)"
            : "This objective was not demonstrated yet. Try including it in your next attempt. (Simulated feedback)";

    return {
      objectiveId: obj.id,
      score,
      evidence,
      explanation,
    };
  });

  const isKn = coachingLanguage === "kn-IN";
  const exampleByScenario: Record<Scenario["id"], string> = {
    "help-customer":
      "Hello! Welcome to our store. What is your budget? We have wired earphones for ₹399 that suit everyday use.",
    "unhappy-customer":
      "I am sorry about the faulty item. Could I see your receipt? Under store policy, my supervisor must authorize a refund or exchange, so I will call them right now.",
    "talk-supervisor":
      "The front product shelf is completely empty, and I have not checked backroom stock yet. Would you like me to check the stockroom and update you in five minutes?",
  };

  return {
    rawJson: {
      objectives,
      strengths: [
        isKn
          ? "ನೀವು ವಿನಮ್ರವಾಗಿ ಮತ್ತು ಶಾಂತವಾಗಿ ಪ್ರತಿಕ್ರಿಯಿಸಿದ್ದೀರಿ. (ಸಿಮ್ಯುಲೇಟೆಡ್ ಮೋಡ್)"
          : "You stayed polite and focused on the workplace task. (Simulated mode)",
        joinedAll.length > 40
          ? isKn
            ? "ನಿಮ್ಮ ವಾಕ್ಯಗಳು ಸ್ಪಷ್ಟವಾಗಿದ್ದು ಸುಲಭವಾಗಿ ಅರ್ಥವಾಗುತ್ತವೆ."
            : "Your replies were clear and easy for the other person to follow."
          : isKn
            ? "ನೀವು ನೇರವಾಗಿ ಮತ್ತು ಚಿಕ್ಕ ವಾಕ್ಯಗಳಲ್ಲಿ ಮಾತನಾಡಿದ್ದೀರಿ."
            : "You kept your replies concise and direct.",
      ],
      improvements: [
        {
          advice: isKn
            ? "ಪ್ರಮುಖ ನಿಯಮ ಅಥವಾ ಸಂಖ್ಯೆಯನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿ ಮುಂದಿನ ಹಂತವನ್ನು ಖಚಿತಪಡಿಸಿ."
            : "State the key scenario fact clearly and confirm the next step.",
          englishExample: exampleByScenario[scenario.id],
          explanation: isKn
            ? "ಈ ವಾಕ್ಯವನ್ನು ಬಳಸಿದರೆ ಕೆಲಸದ ಸ್ಥಳದಲ್ಲಿ ಗೊಂದಲವಿಲ್ಲದೆ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಬಹುದು."
            : "Using a clear, structured line like this avoids confusion and keeps the interaction professional.",
        },
      ],
      spokenSummary: isKn
        ? "ಒಳ್ಳೆಯ ಅಭ್ಯಾಸ! ಈ ಸಿಮ್ಯುಲೇಟೆಡ್ ವರದಿಯಲ್ಲಿ ನಿಮ್ಮ ನಾಲ್ಕು ಗುರಿಗಳ ಫಲಿತಾಂಶ ಮತ್ತು ಉಪಯುಕ್ತ ಇಂಗ್ಲಿಷ್ ವಾಕ್ಯವನ್ನು ನೋಡಬಹುದು."
        : "Nice practice run! Review your four objective results and try the example phrase on your next attempt.",
    },
    inputTokens: 0,
    outputTokens: 0,
    requestId: "mock-eval",
  };
}

export class MockSarvamAdapter implements SarvamAdapter {
  readonly mode = "mock" as const;

  async transcribeAudio(params: {
    file: Blob;
    filename: string;
    mimeType: string;
    estimatedSeconds: number;
  }): Promise<SttResult> {
    await new Promise((r) => setTimeout(r, 250));
    return {
      transcript:
        "Hello, I am sorry for the inconvenience. Could you please share the receipt so I can check the next step?",
      detectedLanguage: "en-IN",
      requestId: "mock-stt",
      estimatedSeconds: params.estimatedSeconds,
    };
  }

  async generateRoleplayReply(params: {
    sessionId: string;
    scenario: Scenario;
    turns: Turn[];
    isFinalTurn: boolean;
  }): Promise<RoleplayResult> {
    await new Promise((r) => setTimeout(r, 220));
    const learnerCount = params.turns.filter((t) => t.speaker === "learner").length;
    return {
      replyText: getMockCharacterReply(
        params.scenario,
        learnerCount,
        params.isFinalTurn
      ),
      inputTokens: 0,
      outputTokens: 0,
      requestId: "mock-chat",
    };
  }

  async generateEvaluation(params: {
    scenario: Scenario;
    transcript: Turn[];
    coachingLanguage: Language;
  }): Promise<EvalRawResult> {
    await new Promise((r) => setTimeout(r, 320));
    return scoreLearnerEvidenceMock(
      params.scenario,
      params.transcript,
      params.coachingLanguage
    );
  }

  async synthesizeSpeech(params: {
    text: string;
    languageCode: Language;
  }): Promise<TtsResult> {
    await new Promise((r) => setTimeout(r, 120));
    return {
      audioBuffer: createMockSilentMp3(),
      contentType: "audio/mpeg",
      charCount: params.text.length,
    };
  }
}
