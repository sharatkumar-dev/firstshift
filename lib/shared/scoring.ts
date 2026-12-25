import { ModelAssessmentSchema } from "./schemas";
import type {
  Assessment,
  ModelAssessment,
  Scenario,
  Turn,
} from "./types";

export const MAX_POINTS_PER_OBJECTIVE = 2;
export const OBJECTIVE_COUNT = 4;
export const MAX_TOTAL_POINTS = MAX_POINTS_PER_OBJECTIVE * OBJECTIVE_COUNT; // 8

/**
 * Normalizes whitespace and quotes consistently for grounded evidence checks
 * without altering words or semantic meaning.
 */
export function normalizeForQuoteMatch(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export type ValidationResult =
  | { ok: true; value: ModelAssessment }
  | { ok: false; errors: string[] };

/**
 * Validates raw model assessment against schema, expected objective IDs,
 * learner-only turn IDs, and exact substring quote grounding.
 */
export function validateModelAssessment(
  raw: unknown,
  scenario: Scenario,
  transcript: Turn[]
): ValidationResult {
  const parsed = ModelAssessmentSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map(
        (i) => `${i.path.join(".") || "root"}: ${i.message}`
      ),
    };
  }

  const value = parsed.data;
  const errors: string[] = [];

  const expectedIds = new Set(scenario.objectives.map((o) => o.id));
  const seenIds = new Set<string>();
  const learnerTurns = new Map<string, string>();
  for (const turn of transcript) {
    if (turn.speaker === "learner") {
      learnerTurns.set(turn.id, normalizeForQuoteMatch(turn.text));
    }
  }

  for (const obj of value.objectives) {
    if (!expectedIds.has(obj.objectiveId)) {
      errors.push(`Unknown objectiveId: ${obj.objectiveId}`);
    }
    if (seenIds.has(obj.objectiveId)) {
      errors.push(`Duplicate objectiveId: ${obj.objectiveId}`);
    }
    seenIds.add(obj.objectiveId);

    if (obj.score > 0 && obj.evidence.length === 0) {
      errors.push(
        `Objective ${obj.objectiveId} has score ${obj.score} without learner evidence.`
      );
    }

    for (const ev of obj.evidence) {
      const turnText = learnerTurns.get(ev.turnId);
      if (!turnText) {
        errors.push(
          `Objective ${obj.objectiveId} cites non-learner or unknown turnId: ${ev.turnId}`
        );
        continue;
      }
      const normQuote = normalizeForQuoteMatch(ev.quote);
      if (!normQuote || !turnText.includes(normQuote)) {
        errors.push(
          `Objective ${obj.objectiveId} quote not found in turn ${ev.turnId}: "${ev.quote}"`
        );
      }
    }
  }

  for (const expectedId of expectedIds) {
    if (!seenIds.has(expectedId)) {
      errors.push(`Missing objectiveId: ${expectedId}`);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  // Reorder deterministically to match canonical scenario objective order
  const byId = new Map(value.objectives.map((o) => [o.objectiveId, o]));
  const orderedObjectives = scenario.objectives.map((o) => byId.get(o.id)!);

  return {
    ok: true,
    value: {
      ...value,
      objectives: orderedObjectives,
    },
  };
}

/**
 * Deterministic score computation outside the LLM.
 * Returns exact unrounded percentage (e.g. 5/8 = 62.5).
 */
export function computeTotalScore(model: ModelAssessment): {
  totalPoints: number;
  totalPercent: number;
} {
  const totalPoints = model.objectives.reduce((sum, obj) => sum + obj.score, 0);
  const totalPercent = (totalPoints / MAX_TOTAL_POINTS) * 100;
  return { totalPoints, totalPercent };
}

export function formatRoundedPercent(percent: number): string {
  return `${Math.round(percent)}%`;
}

/**
 * Formats signed percentage-point difference from unrounded totals.
 * Preserves .5 when present (e.g., +12.5 pp) so rounded arithmetic never misleads.
 */
export function formatDeltaPp(deltaPercent: number): string {
  const rounded = Math.round(deltaPercent * 10) / 10;
  const formatted = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
  if (rounded > 0) return `+${formatted} pp`;
  if (rounded < 0) return `${formatted} pp`;
  return "0 pp";
}

export type ComparisonSummary = {
  previous: Assessment;
  current: Assessment;
  deltaPoints: number;
  deltaPercent: number;
  deltaLabel: string;
  outcome: "improved" | "unchanged" | "decreased";
  objectiveDiffs: Array<{
    objectiveId: string;
    previousScore: 0 | 1 | 2;
    currentScore: 0 | 1 | 2;
    diff: number;
    status: "improved" | "unchanged" | "decreased";
    explanation: string;
  }>;
};

/**
 * Only compares completed attempts sharing identical scenarioId and rubricVersion.
 */
export function canCompareAttempts(a: Assessment, b: Assessment): boolean {
  return (
    a.attemptId !== b.attemptId &&
    a.scenarioId === b.scenarioId &&
    a.rubricVersion === b.rubricVersion
  );
}

export function buildRetryComparison(
  previous: Assessment,
  current: Assessment
): ComparisonSummary | null {
  if (!canCompareAttempts(previous, current)) {
    return null;
  }

  const deltaPoints = current.totalPoints - previous.totalPoints;
  const deltaPercent = current.totalPercent - previous.totalPercent;
  const outcome =
    deltaPercent > 0 ? "improved" : deltaPercent < 0 ? "decreased" : "unchanged";

  const prevById = new Map(previous.objectives.map((o) => [o.objectiveId, o]));
  const objectiveDiffs = current.objectives.map((curr) => {
    const prevScore = (prevById.get(curr.objectiveId)?.score ?? 0) as 0 | 1 | 2;
    const diff = curr.score - prevScore;
    return {
      objectiveId: curr.objectiveId,
      previousScore: prevScore,
      currentScore: curr.score,
      diff,
      status:
        diff > 0
          ? ("improved" as const)
          : diff < 0
            ? ("decreased" as const)
            : ("unchanged" as const),
      explanation: curr.explanation,
    };
  });

  return {
    previous,
    current,
    deltaPoints,
    deltaPercent,
    deltaLabel: formatDeltaPp(deltaPercent),
    outcome,
    objectiveDiffs,
  };
}

export function getPreviousComparableAttempt(
  current: Assessment,
  history: Assessment[]
): Assessment | null {
  const candidates = history
    .filter(
      (item) =>
        canCompareAttempts(item, current) &&
        new Date(item.finishedAt).getTime() <= new Date(current.finishedAt).getTime()
    )
    .sort(
      (a, b) =>
        new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime()
    );

  if (current.previousAttemptId) {
    const explicit = candidates.find(
      (c) => c.attemptId === current.previousAttemptId
    );
    if (explicit) return explicit;
  }

  return candidates[0] ?? null;
}

export function summarizeScenarioProgress(
  scenarioId: Scenario["id"],
  history: Assessment[]
) {
  const attempts = history
    .filter((a) => a.scenarioId === scenarioId)
    .sort(
      (a, b) =>
        new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime()
    );

  if (attempts.length === 0) {
    return {
      count: 0,
      latest: null as Assessment | null,
      best: null as Assessment | null,
      latestDeltaLabel: null as string | null,
    };
  }

  const latest = attempts[0]!;
  const best = attempts.reduce((top, item) =>
    item.totalPercent > top.totalPercent ? item : top
  );
  const previous = attempts[1] ?? null;
  const latestDeltaLabel =
    previous && canCompareAttempts(previous, latest)
      ? formatDeltaPp(latest.totalPercent - previous.totalPercent)
      : null;

  return { count: attempts.length, latest, best, latestDeltaLabel };
}
