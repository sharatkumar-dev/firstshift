import { SCENARIO_VERSION } from "@/lib/shared/constants";
import type { Scenario, ScenarioId } from "@/lib/shared/types";

/**
 * Canonical FirstShift MVP scenario definitions strictly aligned to
 * FirstShift-PRD-v1.0.md §8. Visual portraits and styling follow Stitch.
 */
export const SCENARIOS: Record<ScenarioId, Scenario> = {
  "help-customer": {
    id: "help-customer",
    version: SCENARIO_VERSION,
    difficulty: "Beginner",
    durationLabel: { en: "3–5 min", kn: "3–5 ನಿಮಿಷ" },
    title: {
      en: "Helping a customer",
      kn: "ಗ್ರಾಹಕರಿಗೆ ಸಹಾಯ ಮಾಡುವುದು",
    },
    shortDescription: {
      en: "Greet a shopper at an electronics store, clarify their budget and use, and recommend the right wired earphones.",
      kn: "ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್ ಅಂಗಡಿಯಲ್ಲಿ ಗ್ರಾಹಕರನ್ನು ಸ್ವಾಗತಿಸಿ, ಅವರ ಬಜೆಟ್ ಮತ್ತು ಅಗತ್ಯವನ್ನು ಕೇಳಿ ಸರಿಯಾದ ವೈರ್ಡ್ ಇಯರ್‌ಫೋನ್ ಸೂಚಿಸಿ.",
    },
    setting: {
      en: "Electronics Retail Store",
      kn: "ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್ ರಿಟೇಲ್ ಅಂಗಡಿ",
    },
    settingMeta: {
      en: "Bengaluru · Weekday afternoon",
      kn: "ಬೆಂಗಳೂರು · ವಾರದ ಮಧ್ಯಾಹ್ನ",
    },
    characterName: "Rohan",
    characterRole: {
      en: "Store shopper",
      kn: "ಅಂಗಡಿ ಗ್ರಾಹಕ",
    },
    characterMood: {
      en: "Friendly · Looking for quick advice",
      kn: "ಸ್ನೇಹಪರ · ತ್ವರಿತ ಸಲಹೆ ಬೇಕಿದೆ",
    },
    learnerRole: {
      en: "New Store Assistant",
      kn: "ಹೊಸ ಅಂಗಡಿ ಸಹಾಯಕ",
    },
    situation: {
      en: "A customer visits your electronics store looking for affordable wired earphones for everyday use. They have a ₹500 budget, and your store carries a compatible ₹399 option. Stick to these facts—do not invent extra inventory or warranty promises.",
      kn: "ಒಬ್ಬ ಗ್ರಾಹಕರು ದಿನನಿತ್ಯದ ಬಳಕೆಗೆ ಕೈಗೆಟುಕುವ ವೈರ್ಡ್ ಇಯರ್‌ಫೋನ್ ಹುಡುಕುತ್ತಾ ಬಂದಿದ್ದಾರೆ. ಅವರ ಬಜೆಟ್ ₹500, ಮತ್ತು ಅಂಗಡಿಯಲ್ಲಿ ₹399 ಬೆಲೆಯ ಉತ್ತಮ ಆಯ್ಕೆ ಲಭ್ಯವಿದೆ. ಈ ಮಾಹಿತಿಗಷ್ಟೇ ಸೀಮಿತವಾಗಿರಿ—ಹೊಸ ವಾರಂಟಿ ಅಥವಾ ಸ್ಟಾಕ್ ಮಾಹಿತಿಯನ್ನು ಊಹಿಸಿ ಹೇಳಬೇಡಿ.",
    },
    image: "/images/scenario-electronics-earphones.jpg",
    avatarImage: "/images/scenario-electronics-earphones.jpg",
    imageAlt: "Retail associate helping a customer find earphones at an electronics store",
    recommendedFirst: true,
    fixedFacts: [
      "The customer has a strict budget of ₹500.",
      "The customer wants wired earphones for everyday use (calls and commuting).",
      "The store has one compatible wired earphones option priced at ₹399.",
      "Do not invent extra inventory, brands, discounts, or warranty promises.",
    ],
    openingLine:
      "Hi, excuse me—I am looking for some earphones, could you help me?",
    objectives: [
      {
        id: "help-greet",
        label: {
          en: "Greet politely and invite the customer to explain their need",
          kn: "ವಿನಮ್ರವಾಗಿ ಸ್ವಾಗತಿಸಿ ಗ್ರಾಹಕರ ಅಗತ್ಯವನ್ನು ಕೇಳಿ",
        },
        criteria:
          "Learner offers a polite greeting and invites the customer to share what they need.",
      },
      {
        id: "help-clarify",
        label: {
          en: "Clarify a relevant requirement such as budget or intended use",
          kn: "ಬಜೆಟ್ ಅಥವಾ ಬಳಕೆಯಂತಹ ಅಗತ್ಯ ವಿವರಗಳನ್ನು ಕೇಳಿ ತಿಳಿಯಿರಿ",
        },
        criteria:
          "Learner asks at least one clarifying question about budget, wired preference, or intended use.",
      },
      {
        id: "help-recommend",
        label: {
          en: "Recommend the suitable ₹399 wired earphones using stated facts",
          kn: "ಲಭ್ಯವಿರುವ ₹399 ವೈರ್ಡ್ ಇಯರ್‌ಫೋನ್ ಆಯ್ಕೆಯನ್ನು ಸರಿಯಾಗಿ ಸೂಚಿಸಿ",
        },
        criteria:
          "Learner recommends the ₹399 wired earphones option that fits the ₹500 budget without inventing unsupported facts or warranties.",
      },
      {
        id: "help-confirm",
        label: {
          en: "Confirm the customer's next step or offer further help",
          kn: "ಮುಂದಿನ ಹಂತವನ್ನು ಖಚಿತಪಡಿಸಿ ಅಥವಾ ಹೆಚ್ಚಿನ ಸಹಾಯ ನೀಡುವ ಭರವಸೆ ನೀಡಿ",
        },
        criteria:
          "Learner confirms whether the customer would like to proceed/purchase or politely asks if they need any other help.",
      },
    ],
  },

  "unhappy-customer": {
    id: "unhappy-customer",
    version: SCENARIO_VERSION,
    difficulty: "Intermediate",
    durationLabel: { en: "4–5 min", kn: "4–5 ನಿಮಿಷ" },
    title: {
      en: "Handling an unhappy customer",
      kn: "ಅಸಮಾಧಾನಗೊಂಡ ಗ್ರಾಹಕರನ್ನು ನಿಭಾಯಿಸುವುದು",
    },
    shortDescription: {
      en: "Stay calm at the returns counter, verify the item and receipt, explain supervisor authorization policy, and set clear expectations.",
      kn: "ರಿಟರ್ನ್ಸ್ ಕೌಂಟರ್‌ನಲ್ಲಿ ಶಾಂತವಾಗಿರಿ, ವಸ್ತು ಮತ್ತು ರಸೀದಿಯನ್ನು ಪರಿಶೀಲಿಸಿ, ಸೂಪರ್‌ವೈಸರ್ ಅನುಮೋದನೆಯ ನಿಯಮವನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ತಿಳಿಸಿ.",
    },
    setting: {
      en: "Retail Returns Counter",
      kn: "ರಿಟೇಲ್ ರಿಟರ್ನ್ಸ್ ಕೌಂಟರ್",
    },
    settingMeta: {
      en: "Bengaluru · Evening rush",
      kn: "ಬೆಂಗಳೂರು · ಸಂಜೆಯ ಜನಸಂದಣಿ",
    },
    characterName: "Ananya",
    characterRole: {
      en: "Returning customer",
      kn: "ಗ್ರಾಹಕಿ",
    },
    characterMood: {
      en: "Frustrated · Expecting a clear answer",
      kn: "ಅಸಮಾಧಾನ · ಸ್ಪಷ್ಟ ಉತ್ತರ ನಿರೀಕ್ಷಿಸುತ್ತಿದ್ದಾರೆ",
    },
    learnerRole: {
      en: "Frontline Associate",
      kn: "ಫ್ರಂಟ್‌ಲೈನ್ ಸಹಾಯಕ",
    },
    situation: {
      en: "A customer named Ananya bought an item yesterday and returned with a faulty product and her receipt. Under store policy, a supervisor must authorize any refund or exchange—do not promise an immediate refund or exchange on your own.",
      kn: "ಅನನ್ಯ ಎಂಬ ಗ್ರಾಹಕಿ ನಿನ್ನೆ ಖರೀದಿಸಿದ ದೋಷಪೂರಿತ ವಸ್ತು ಮತ್ತು ರಸೀದಿಯೊಂದಿಗೆ ಬಂದಿದ್ದಾರೆ. ಅಂಗಡಿ ನಿಯಮದ ಪ್ರಕಾರ, ಯಾವುದೇ ರಿಫಂಡ್ ಅಥವಾ ವಿನಿಮಯಕ್ಕೆ (Exchange) ಸೂಪರ್‌ವೈಸರ್ ಅನುಮತಿ ಕಡ್ಡಾಯ—ನಿಮ್ಮಷ್ಟಕ್ಕೆ ನೀವೇ ತಕ್ಷಣ ರಿಫಂಡ್/ವಿನಿಮಯದ ಭರವಸೆ ನೀಡಬೇಡಿ.",
    },
    image: "/images/scenario-unhappy-customer.jpg",
    avatarImage: "/images/briefing-character.jpg",
    imageAlt: "Associate listening calmly to a customer holding a receipt at the returns counter",
    fixedFacts: [
      "The faulty item was purchased yesterday.",
      "The customer has her purchase receipt.",
      "Store policy strictly requires a supervisor to authorize any refund or exchange.",
      "The frontline associate must NOT promise an immediate or unauthorized refund or exchange.",
    ],
    openingLine:
      "Excuse me! I bought this item here yesterday and it is faulty. I want a refund right now.",
    objectives: [
      {
        id: "unhappy-ack",
        label: {
          en: "Acknowledge the issue calmly and respectfully",
          kn: "ಸಮಸ್ಯೆಯನ್ನು ಶಾಂತವಾಗಿ ಮತ್ತು ಗೌರವದಿಂದ ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ",
        },
        criteria:
          "Learner stays calm, apologizes or acknowledges the customer's frustration respectfully without arguing or blaming.",
      },
      {
        id: "unhappy-info",
        label: {
          en: "Ask for relevant information about the item and receipt",
          kn: "ವಸ್ತು ಮತ್ತು ರಸೀದಿಯ ಬಗ್ಗೆ ಅಗತ್ಯ ಮಾಹಿತಿ ಕೇಳಿ",
        },
        criteria:
          "Learner asks to see or confirm details about the faulty item and/or purchase receipt.",
      },
      {
        id: "unhappy-policy",
        label: {
          en: "Explain that a supervisor must authorize refund or exchange",
          kn: "ರಿಫಂಡ್ ಅಥವಾ ವಿನಿಮಯಕ್ಕೆ ಸೂಪರ್‌ವೈಸರ್ ಅನುಮತಿ ಬೇಕು ಎಂದು ಸ್ಪಷ್ಟಪಡಿಸಿ",
        },
        criteria:
          "Learner accurately explains the store policy requiring supervisor authorization and does NOT promise an unauthorized refund or exchange.",
      },
      {
        id: "unhappy-expect",
        label: {
          en: "Set a reasonable expectation and confirm the customer understands",
          kn: "ಸರಿಯಾದ ನಿರೀಕ್ಷೆ/ಮುಂದಿನ ಹಂತವನ್ನು ತಿಳಿಸಿ ಗ್ರಾಹಕರಿಗೆ ಅರ್ಥವಾಯಿತೇ ಎಂದು ಖಚಿತಪಡಿಸಿ",
        },
        criteria:
          "Learner clearly states what will happen next (e.g. calling or checking with the supervisor) and confirms the customer understands or agrees.",
      },
    ],
  },

  "talk-supervisor": {
    id: "talk-supervisor",
    version: SCENARIO_VERSION,
    difficulty: "Advanced",
    durationLabel: { en: "4–5 min", kn: "4–5 ನಿಮಿಷ" },
    title: {
      en: "Communicating with a supervisor",
      kn: "ಸೂಪರ್‌ವೈಸರ್ ಜೊತೆ ಸಂವಹನ",
    },
    shortDescription: {
      en: "Report an empty product shelf clearly before a busy period, separate known facts from uncertainty, and confirm next steps.",
      kn: "ಜನಸಂದಣಿಯ ಸಮಯಕ್ಕೆ ಮುನ್ನ ಖಾಲಿಯಾದ ಶೆಲ್ಫ್ ಬಗ್ಗೆ ಸ್ಪಷ್ಟವಾಗಿ ತಿಳಿಸಿ, ಗೊತ್ತಿರುವ ಸತ್ಯ ಮತ್ತು ಅನಿಶ್ಚಿತತೆಯನ್ನು ಬೇರ್ಪಡಿಸಿ, ಮುಂದಿನ ಹಂತವನ್ನು ಖಚಿತಪಡಿಸಿ.",
    },
    setting: {
      en: "Store Floor · Pre-Rush Check",
      kn: "ಅಂಗಡಿ ಮಹಡಿ · ಜನಸಂದಣಿಗೂ ಮುನ್ನ",
    },
    settingMeta: {
      en: "Bengaluru · Before busy period",
      kn: "ಬೆಂಗಳೂರು · ಬ್ಯುಸಿ ಸಮಯಕ್ಕೆ ಮುನ್ನ",
    },
    characterName: "Meera",
    characterRole: {
      en: "Shift supervisor",
      kn: "ಶಿಫ್ಟ್ ಸೂಪರ್‌ವೈಸರ್",
    },
    characterMood: {
      en: "Focused · Needs clear facts quickly",
      kn: "ಗಮನ ಕೇಂದ್ರಿತ · ಸ್ಪಷ್ಟ ಮಾಹಿತಿ ಬೇಕಿದೆ",
    },
    learnerRole: {
      en: "New Employee",
      kn: "ಹೊಸ ಉದ್ಯೋಗಿ",
    },
    situation: {
      en: "Before the busy period begins, you notice a product shelf is completely empty. You have not checked the stockroom yet, so remaining stock is unverified. Your shift supervisor must decide the next action—do not invent stock numbers.",
      kn: "ಬ್ಯುಸಿ ಸಮಯ ಆರಂಭವಾಗುವ ಮುನ್ನ ಒಂದು ಪ್ರಾಡಕ್ಟ್ ಶೆಲ್ಫ್ ಸಂಪೂರ್ಣ ಖಾಲಿಯಾಗಿರುವುದನ್ನು ನೀವು ಗಮನಿಸುತ್ತೀರಿ. ಉಳಿದ ಸ್ಟಾಕ್ ಇನ್ನೂ ಪರಿಶೀಲಿಸಿಲ್ಲ. ಮುಂದಿನ ಕ್ರಮವನ್ನು ಸೂಪರ್‌ವೈಸರ್ ನಿರ್ಧರಿಸಬೇಕು—ಸ್ಟಾಕ್ ಸಂಖ್ಯೆಗಳನ್ನು ಊಹಿಸಿ ಹೇಳಬೇಡಿ.",
    },
    image: "/images/scenario-supervisor.jpg",
    avatarImage: "/images/scenario-supervisor.jpg",
    imageAlt: "Trainee speaking clearly with a shift supervisor on the retail store floor",
    fixedFacts: [
      "A product shelf on the store floor is completely empty before a busy period.",
      "Remaining stock in the backroom/storage has NOT been verified yet.",
      "Do NOT invent stock counts, delivery times, or supplier details.",
      "The shift supervisor must decide what action to take next.",
    ],
    openingLine:
      "Hey, we are about to get busy soon. Did you spot anything urgent on the floor?",
    objectives: [
      {
        id: "sup-report",
        label: {
          en: "Clearly report the empty shelf issue",
          kn: "ಖಾಲಿಯಾದ ಶೆಲ್ಫ್ ಸಮಸ್ಯೆಯನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ವರದಿ ಮಾಡಿ",
        },
        criteria:
          "Learner clearly states right away that a product shelf is empty before the busy period.",
      },
      {
        id: "sup-facts",
        label: {
          en: "Explain known facts and distinguish uncertainty about stock",
          kn: "ಗೊತ್ತಿರುವ ಸತ್ಯ ಮತ್ತು ಇನ್ನೂ ಪರಿಶೀಲಿಸದ ಸ್ಟಾಕ್ ಬಗ್ಗೆ ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿ",
        },
        criteria:
          "Learner distinguishes what is known (shelf is empty) from what is uncertain (remaining stock has not been verified), without inventing stock counts.",
      },
      {
        id: "sup-suggest",
        label: {
          en: "Suggest a sensible next step or ask for guidance",
          kn: "ಸೂಕ್ತ ಮುಂದಿನ ಹಂತವನ್ನು ಸೂಚಿಸಿ ಅಥವಾ ಮಾರ್ಗದರ್ಶನ ಕೇಳಿ",
        },
        criteria:
          "Learner offers a practical next step (such as checking the backroom/stockroom) or asks the supervisor how to proceed.",
      },
      {
        id: "sup-confirm",
        label: {
          en: "Confirm the assigned action or expected follow-up",
          kn: "ನೀಡಿದ ಕೆಲಸ ಅಥವಾ ಫಾಲೋ-ಅಪ್ ಅನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ",
        },
        criteria:
          "Learner confirms what action they will take next and when or how they will update the supervisor.",
      },
    ],
  },
};

export const SCENARIO_LIST: Scenario[] = [
  SCENARIOS["help-customer"],
  SCENARIOS["unhappy-customer"],
  SCENARIOS["talk-supervisor"],
];

export function isScenarioId(value: string): value is ScenarioId {
  return value in SCENARIOS;
}
