import { describe, expect, it } from "vitest";
import { SCENARIOS } from "@/lib/scenarios";
import {
  buildRetryComparison,
  canCompareAttempts,
  computeTotalScore,
  formatDeltaPp,
  formatRoundedPercent,
  validateModelAssessment,
} from "@/lib/shared/scoring";
import type { Assessment, ModelAssessment, Turn } from "@/lib/shared/types";

const scenarioA = SCENARIOS["help-customer"];
const sampleTranscript: Turn[] = [
  {
    id: "t0",
    speaker: "character",
    text: scenarioA.openingLine,
    inputType: "system",
    createdAt: "2026-12-25T10:00:00.000Z",
  },
  {
    id: "t1",
    speaker: "learner",
    text: "Hello, welcome to our store. What is your budget and how will you use the earphones?",
    inputType: "voice",
    createdAt: "2026-12-25T10:00:20.000Z",
  },
  {
    id: "t2",
    speaker: "character",
    text: "I have a ₹500 budget and want wired earphones for everyday calls.",
    inputType: "system",
    createdAt: "2026-12-25T10:00:25.000Z",
  },
  {
    id: "t3",
    speaker: "learner",
    text: "We have wired earphones for ₹399. Would you like to buy them?",
    inputType: "text",
    createdAt: "2026-12-25T10:00:45.000Z",
  },
];

function makeValidModel(scores: [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2]): ModelAssessment {
  const quotes = [
    { turnId: "t1", quote: "Hello, welcome to our store." },
    { turnId: "t1", quote: "What is your budget" },
    { turnId: "t3", quote: "wired earphones for ₹399" },
    { turnId: "t3", quote: "Would you like to buy them?" },
  ];
  return {
    objectives: scenarioA.objectives.map((o, i) => ({
      objectiveId: o.id,
      score: scores[i]!,
      evidence: scores[i]! > 0 ? [quotes[i]!] : [],
      explanation: `Feedback for ${o.id}`,
    })),
    strengths: ["Polite greeting and clear suggestion."],
    improvements: [
      {
        advice: "Ask about daily use too.",
        englishExample: "Do you need these for daily calls?",
        explanation: "Helps confirm the fit.",
      },
    ],
    spokenSummary: "Good practice run. Keep asking clear questions.",
  };
}

describe("deterministic scoring", () => {
  it("computes 0%, 62.5% (5/8), and 100% accurately", () => {
    expect(computeTotalScore(makeValidModel([0, 0, 0, 0]))).toEqual({
      totalPoints: 0,
      totalPercent: 0,
    });
    const five = computeTotalScore(makeValidModel([2, 2, 1, 0]));
    expect(five.totalPoints).toBe(5);
    expect(five.totalPercent).toBe(62.5);
    expect(formatRoundedPercent(five.totalPercent)).toBe("63%");

    expect(computeTotalScore(makeValidModel([2, 2, 2, 2]))).toEqual({
      totalPoints: 8,
      totalPercent: 100,
    });
  });

  it("formats signed deltas from unrounded totals without losing .5 pp", () => {
    expect(formatDeltaPp(12.5)).toBe("+12.5 pp");
    expect(formatDeltaPp(-12.5)).toBe("-12.5 pp");
    expect(formatDeltaPp(25)).toBe("+25 pp");
    expect(formatDeltaPp(0)).toBe("0 pp");
  });
});

describe("evidence validator", () => {
  it("accepts a valid grounded assessment", () => {
    const result = validateModelAssessment(
      makeValidModel([2, 1, 2, 0]),
      scenarioA,
      sampleTranscript
    );
    expect(result.ok).toBe(true);
  });

  it("rejects character-only evidence turn IDs", () => {
    const model = makeValidModel([2, 2, 2, 2]);
    model.objectives[1]!.evidence = [
      { turnId: "t2", quote: "I have a ₹500 budget" },
    ];
    const result = validateModelAssessment(model, scenarioA, sampleTranscript);
    expect(result.ok).toBe(false);
  });

  it("rejects fabricated quotes not present in learner turn", () => {
    const model = makeValidModel([2, 2, 2, 2]);
    model.objectives[0]!.evidence = [
      { turnId: "t1", quote: "Good morning sir, please sit down" },
    ];
    const result = validateModelAssessment(model, scenarioA, sampleTranscript);
    expect(result.ok).toBe(false);
  });

  it("rejects non-zero score without evidence", () => {
    const model = makeValidModel([1, 0, 0, 0]);
    model.objectives[0]!.evidence = [];
    const result = validateModelAssessment(model, scenarioA, sampleTranscript);
    expect(result.ok).toBe(false);
  });

  it("rejects unknown or duplicate objective IDs", () => {
    const model = makeValidModel([1, 1, 1, 1]);
    model.objectives[3]!.objectiveId = "fake-id";
    expect(validateModelAssessment(model, scenarioA, sampleTranscript).ok).toBe(
      false
    );

    const dup = makeValidModel([1, 1, 1, 1]);
    dup.objectives[3]!.objectiveId = dup.objectives[0]!.objectiveId;
    expect(validateModelAssessment(dup, scenarioA, sampleTranscript).ok).toBe(
      false
    );
  });
});

describe("retry comparison rules", () => {
  const base = (
    id: string,
    scores: [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2],
    overrides: Partial<Assessment> = {}
  ): Assessment => {
    const model = makeValidModel(scores);
    const { totalPoints, totalPercent } = computeTotalScore(model);
    return {
      ...model,
      attemptId: id,
      scenarioId: "help-customer",
      rubricVersion: "1.0.0",
      coachingLanguage: "kn-IN",
      totalPoints,
      totalPercent,
      transcript: sampleTranscript,
      finishedAt: "2026-12-25T10:10:00.000Z",
      mode: "mock",
      ...overrides,
    };
  };

  it("blocks comparison across different scenarios or rubric versions", () => {
    const a = base("a1", [1, 1, 1, 1]);
    const diffScenario = base("a2", [2, 2, 2, 2], {
      scenarioId: "unhappy-customer",
    });
    const diffRubric = base("a3", [2, 2, 2, 2], { rubricVersion: "2.0.0" });
    expect(canCompareAttempts(a, diffScenario)).toBe(false);
    expect(canCompareAttempts(a, diffRubric)).toBe(false);
    expect(buildRetryComparison(a, diffRubric)).toBeNull();
  });

  it("computes objective-by-objective diffs and exact unrounded delta", () => {
    const prev = base("a1", [2, 1, 0, 1]); // 4/8 = 50%
    const curr = base("a2", [2, 2, 1, 0]); // 5/8 = 62.5%
    const cmp = buildRetryComparison(prev, curr);
    expect(cmp).not.toBeNull();
    expect(cmp!.deltaPercent).toBe(12.5);
    expect(cmp!.deltaLabel).toBe("+12.5 pp");
    expect(cmp!.outcome).toBe("improved");
    expect(cmp!.objectiveDiffs[0]!.status).toBe("unchanged");
    expect(cmp!.objectiveDiffs[1]!.status).toBe("improved");
    expect(cmp!.objectiveDiffs[3]!.status).toBe("decreased");
  });
});
