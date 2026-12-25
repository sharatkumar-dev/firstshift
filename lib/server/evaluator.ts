import {
  computeTotalScore,
  validateModelAssessment,
} from "@/lib/shared/scoring";
import type { ActiveSession, Assessment, Scenario } from "@/lib/shared/types";
import { AppError } from "./errors";
import { recordUsage, reserveSessionCall } from "./quota";
import type { SarvamAdapter } from "./sarvam/types";

/**
 * Runs structured evaluation with strict local validation and one bounded
 * repair attempt. Never fabricates a score if validation still fails.
 */
export async function runValidatedEvaluation(params: {
  session: ActiveSession;
  scenario: Scenario;
  adapter: SarvamAdapter;
}): Promise<Assessment> {
  const { session, scenario, adapter } = params;

  await reserveSessionCall(session, "eval");
  const firstAttempt = await adapter.generateEvaluation({
    scenario,
    transcript: session.turns,
    coachingLanguage: session.coachingLanguage,
  });

  await recordUsage({
    evalCalls: 1,
    llmInputTokens: firstAttempt.inputTokens,
    llmOutputTokens: firstAttempt.outputTokens,
  });

  const firstValidation = validateModelAssessment(
    firstAttempt.rawJson,
    scenario,
    session.turns
  );

  let validated = firstValidation.ok ? firstValidation.value : null;

  if (!validated && !firstValidation.ok) {
    // One bounded repair call sharing the session's eval allowance
    await reserveSessionCall(session, "eval");
    const repairAttempt = await adapter.generateEvaluation({
      scenario,
      transcript: session.turns,
      coachingLanguage: session.coachingLanguage,
      repairErrors: firstValidation.errors,
    });

    await recordUsage({
      evalCalls: 1,
      llmInputTokens: repairAttempt.inputTokens,
      llmOutputTokens: repairAttempt.outputTokens,
    });

    const repairValidation = validateModelAssessment(
      repairAttempt.rawJson,
      scenario,
      session.turns
    );

    if (!repairValidation.ok) {
      throw new AppError(
        502,
        "INVALID_EVALUATION",
        "Coaching evaluation could not be verified right now. Please try finishing again.",
        true
      );
    }

    validated = repairValidation.value;
  }

  if (!validated) {
    throw new AppError(
      502,
      "INVALID_EVALUATION",
      "Coaching evaluation could not be verified right now.",
      true
    );
  }

  const { totalPoints, totalPercent } = computeTotalScore(validated);

  return {
    ...validated,
    attemptId: session.id,
    scenarioId: session.scenarioId,
    rubricVersion: session.rubricVersion,
    coachingLanguage: session.coachingLanguage,
    totalPoints,
    totalPercent,
    transcript: session.turns,
    finishedAt: new Date().toISOString(),
    mode: adapter.mode,
  };
}
