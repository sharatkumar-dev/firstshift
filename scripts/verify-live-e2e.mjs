import fs from "node:fs";
import path from "node:path";

// Minimal .env loader (no external dependency)
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const raw of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const eq = line.indexOf("=");
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

const API_KEY = process.env.SARVAM_API_KEY;
if (!API_KEY) {
  console.error("SARVAM_API_KEY missing in .env");
  process.exit(1);
}

const BASE = "https://api.sarvam.ai";
const headers = {
  "api-subscription-key": API_KEY,
  "Content-Type": "application/json",
};

function norm(s) {
  return s
    .normalize("NFC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

async function testEval(label, coachingLanguage, reasoningEffort, responseFormat) {
  const learnerTurn1 =
    "I am very sorry about the faulty item. Could I see your receipt? Under store policy my supervisor must authorize a refund, so I will call them right now.";
  const isKn = coachingLanguage === "kn-IN";

  const sys = [
    "You are an objective, supportive workplace communication coach evaluating a first-time retail worker's practice transcript.",
    "Return ONLY a single valid JSON object with EXACTLY these keys:",
    '- "objectives": array of 4 objects, each with { "objectiveId": string, "score": 0|1|2, "evidence": [{ "turnId": string, "quote": string }], "explanation": string }',
    '- "strengths": array of 1 to 2 concise strings',
    '- "improvements": array of 1 to 2 objects, each with { "advice": string, "englishExample": string, "explanation": string }',
    '- "spokenSummary": string (under 400 characters)',
    "Objective IDs: unhappy-ack, unhappy-info, unhappy-policy, unhappy-expect.",
    "Every score of 1 or 2 MUST include at least one evidence object referencing a learner turnId ('l1') with an EXACT verbatim substring quote copied from that learner turn's text.",
    isKn
      ? "Write explanations, strengths, advice, and spokenSummary in clear natural Kannada script (ಕನ್ನಡ). Keep quotes and englishExample in English."
      : "Write explanations, strengths, advice, and spokenSummary in simple, encouraging English.",
  ].join("\n");

  const t0 = Date.now();
  const res = await fetch(`${BASE}/v2/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: process.env.SARVAM_EVALUATOR_MODEL || "sarvam-105b",
      stream: false,
      temperature: reasoningEffort === "none" ? 0.2 : 1.0,
      reasoning_effort: reasoningEffort,
      max_tokens: 1800,
      response_format: responseFormat,
      messages: [
        { role: "system", content: sys },
        {
          role: "user",
          content: JSON.stringify([
            {
              turnId: "t0",
              speaker: "character",
              text: "Excuse me! I bought this item here yesterday and it is faulty. I want a refund right now.",
            },
            { turnId: "l1", speaker: "learner", text: learnerTurn1 },
          ]),
        },
      ],
    }),
  });
  const data = await res.json();
  const c = data?.choices?.[0];
  const raw = c?.message?.content?.trim() || "";
  const ms = Date.now() - t0;
  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    console.log(`[${label}] PARSE FAIL (${res.status}) ${ms}ms finish=${c?.finish_reason} outTok=${data?.usage?.completion_tokens}:`, err.message);
    return { ok: false, data, parsed: null };
  }

  const normL1 = norm(learnerTurn1);
  let groundedOk = true;
  let totalPoints = 0;
  let evMissing = 0;
  for (const obj of parsed.objectives || []) {
    totalPoints += obj.score;
    if (obj.score > 0 && (!obj.evidence || obj.evidence.length === 0)) {
      evMissing += 1;
      groundedOk = false;
    }
    for (const ev of obj.evidence || []) {
      if (ev.turnId !== "l1" || !normL1.includes(norm(ev.quote))) {
        groundedOk = false;
      }
    }
  }
  const hasKannada = /[\u0C80-\u0CFF]/.test(parsed.spokenSummary || "");
  console.log(
    `[${label}] OK (${res.status}) ${ms}ms finish=${c?.finish_reason} outTok=${data?.usage?.completion_tokens} reasTok=${data?.usage?.completion_tokens_details?.reasoning_tokens} pts=${totalPoints}/8 grounded=${groundedOk} evMissing=${evMissing} hasKn=${hasKannada}`
  );
  if (parsed.spokenSummary) {
    console.log(`    spokenSummary: ${parsed.spokenSummary}`);
  }
  return { ok: groundedOk && (parsed.objectives?.length === 4), data, parsed };
}

async function main() {
  let estInr = 0;

  // 1. Compare json_object + none vs low for Kannada coaching
  const knNone = await testEval("KN json_object + none", "kn-IN", "none", { type: "json_object" });
  const knLow = await testEval("KN json_object + low ", "kn-IN", "low", { type: "json_object" });
  const enNone = await testEval("EN json_object + none", "en-IN", "none", { type: "json_object" });

  for (const r of [knNone, knLow, enNone]) {
    estInr += ((r.data?.usage?.prompt_tokens || 0) / 1e6) * 10 + ((r.data?.usage?.completion_tokens || 0) / 1e6) * 25;
  }

  // 2. Bulbul v4 Flash Kannada TTS using the real coaching summary
  const summary =
    knLow.parsed?.spokenSummary ||
    knNone.parsed?.spokenSummary ||
    "ಒಳ್ಳೆಯ ಅಭ್ಯಾಸ! ಗ್ರಾಹಕರಿಗೆ ವಿನಮ್ರವಾಗಿ ಉತ್ತರಿಸಿದ್ದೀರಿ.";
  const ttsKnRes = await fetch(`${BASE}/text-to-speech`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      text: summary.slice(0, 220),
      language_code: "kn-IN",
      model: process.env.SARVAM_TTS_MODEL || "bulbul:v4-flash",
      speaker: process.env.SARVAM_KN_VOICE || "shubh_enhi_ads",
      output_audio_codec: "mp3",
      pace: 1.0,
    }),
  });
  const ttsKn = await ttsKnRes.json();
  const knBytes = ttsKn?.audios?.[0] ? Buffer.from(ttsKn.audios[0], "base64").length : 0;
  estInr += (Math.min(220, summary.length) / 1000) * 2;
  console.log(`[TTS kn-IN] (${ttsKnRes.status}): ${knBytes} bytes`);

  // 3. Bulbul EN -> Saaras v4 STT round-trip
  const enLine = "Under store policy my supervisor must authorize a refund.";
  const ttsEnRes = await fetch(`${BASE}/text-to-speech`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      text: enLine,
      language_code: "en-IN",
      model: process.env.SARVAM_TTS_MODEL || "bulbul:v4-flash",
      speaker: process.env.SARVAM_EN_VOICE || "simran_en_customer",
      output_audio_codec: "mp3",
      pace: 1.0,
    }),
  });
  const ttsEn = await ttsEnRes.json();
  const enBuf = Buffer.from(ttsEn.audios[0], "base64");
  estInr += (enLine.length / 1000) * 2;

  const form = new FormData();
  form.append("file", new Blob([enBuf], { type: "audio/mpeg" }), "verify.mp3");
  form.append("model", process.env.SARVAM_STT_MODEL || "saaras:v4");
  form.append("mode", "codemix");
  form.append("language_code", "unknown");
  const sttRes = await fetch(`${BASE}/speech-to-text`, {
    method: "POST",
    headers: { "api-subscription-key": API_KEY },
    body: form,
  });
  const stt = await sttRes.json();
  estInr += (5 / 60) * 0.49;
  console.log(`[STT round-trip] (${sttRes.status}): "${stt.transcript}" (lang=${stt.language_code})`);

  console.log(`Estimated total verification cost: ₹${estInr.toFixed(3)}`);
}

main().catch((err) => {
  console.error("Live E2E verification failed:", err.message);
  process.exit(1);
});
