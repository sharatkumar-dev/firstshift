import { z } from "zod";
import { LIMITS } from "./constants";

export const LanguageSchema = z.enum(["en-IN", "kn-IN"]);
export const ScenarioIdSchema = z.enum([
  "help-customer",
  "unhappy-customer",
  "talk-supervisor",
]);

export const CreateSessionRequestSchema = z.object({
  scenarioId: ScenarioIdSchema,
  coachingLanguage: LanguageSchema,
  creationId: z.string().min(8).max(80),
});

export const SubmitTurnRequestSchema = z.object({
  idempotencyId: z.string().min(8).max(80),
  expectedRevision: z.number().int().min(0),
  text: z
    .string()
    .transform((s) => s.trim())
    .refine((s) => s.length >= 1, "Please enter a reply before sending.")
    .refine(
      (s) => s.length <= LIMITS.MAX_LEARNER_TEXT_CHARS,
      `Reply must be ${LIMITS.MAX_LEARNER_TEXT_CHARS} characters or fewer.`
    ),
  inputType: z.enum(["voice", "text"]),
});

export const EvaluateSessionRequestSchema = z.object({
  idempotencyId: z.string().min(8).max(80),
  expectedRevision: z.number().int().min(0),
});

export const SpeechRequestSchema = z.object({
  target: z.enum(["turn", "coach"]),
  turnId: z.string().min(1).max(64).optional(),
  languageCode: LanguageSchema.optional(),
});

export const ObjectiveEvidenceSchema = z.object({
  turnId: z.string().min(1),
  quote: z.string().min(1),
});

export const ObjectiveResultSchema = z.object({
  objectiveId: z.string().min(1),
  score: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  evidence: z.array(ObjectiveEvidenceSchema),
  explanation: z.string().min(1).max(400),
});

export const ImprovementItemSchema = z.object({
  advice: z.string().min(1).max(260),
  englishExample: z.string().min(1).max(240),
  explanation: z.string().min(1).max(320),
});

export const ModelAssessmentSchema = z.object({
  objectives: z.array(ObjectiveResultSchema).length(4),
  strengths: z.array(z.string().min(1).max(260)).min(1).max(3),
  improvements: z.array(ImprovementItemSchema).min(1).max(2),
  spokenSummary: z.string().min(1).max(LIMITS.MAX_SPOKEN_SUMMARY_CHARS),
});

export const ASSESSMENT_JSON_SCHEMA = {
  type: "object",
  properties: {
    objectives: {
      type: "array",
      items: {
        type: "object",
        properties: {
          objectiveId: { type: "string" },
          score: { type: "integer", enum: [0, 1, 2] },
          evidence: {
            type: "array",
            items: {
              type: "object",
              properties: {
                turnId: { type: "string" },
                quote: { type: "string" },
              },
              required: ["turnId", "quote"],
              additionalProperties: false,
            },
          },
          explanation: { type: "string" },
        },
        required: ["objectiveId", "score", "evidence", "explanation"],
        additionalProperties: false,
      },
    },
    strengths: {
      type: "array",
      items: { type: "string" },
    },
    improvements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          advice: { type: "string" },
          englishExample: { type: "string" },
          explanation: { type: "string" },
        },
        required: ["advice", "englishExample", "explanation"],
        additionalProperties: false,
      },
    },
    spokenSummary: { type: "string" },
  },
  required: ["objectives", "strengths", "improvements", "spokenSummary"],
  additionalProperties: false,
} as const;
