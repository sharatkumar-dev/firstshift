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

async function testRoleplay() {
  const t0 = Date.now();
  const res = await fetch(`${BASE}/v2/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: process.env.SARVAM_ROLEPLAY_MODEL || "sarvam-105b-conversations",
      stream: false,
      temperature: 0.6,
      max_tokens: 120,
      messages: [
        { role: "system", content: "You are a retail customer with a 500 rupee budget wanting wired earphones. Reply in one short English sentence." },
        { role: "user", content: "Hello! Welcome to our electronics store. How can I help you today?" },
      ],
    }),
  });
  const body = await res.json();
  console.log(`[1] Roleplay (${res.status}) ${Date.now() - t0}ms:`, JSON.stringify({
    finish_reason: body?.choices?.[0]?.finish_reason,
    content: body?.choices?.[0]?.message?.content,
    usage: body?.usage,
  }));
  return res.ok;
}

async function testEvalStrictSchema() {
  const t0 = Date.now();
  const schema = {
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
      summary: { type: "string" },
    },
    required: ["objectives", "summary"],
    additionalProperties: false,
  };
  const res = await fetch(`${BASE}/v2/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: process.env.SARVAM_EVALUATOR_MODEL || "sarvam-105b",
      stream: false,
      temperature: 0.2,
      reasoning_effort: "none",
      max_tokens: 600,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "firstshift_smoke",
          strict: true,
          schema,
        },
      },
      messages: [
        { role: "system", content: "Return strict JSON evaluating whether the learner greeted politely in turn t1." },
        { role: "user", content: 'Turn t1 (learner): "Hello, welcome to our store. How can I help you today?" Objective ID: obj-greet.' },
      ],
    }),
  });
  const body = await res.json();
  console.log(`[2] Eval strict json_schema (${res.status}) ${Date.now() - t0}ms:`, JSON.stringify({
    finish_reason: body?.choices?.[0]?.finish_reason,
    content: body?.choices?.[0]?.message?.content?.slice(0, 300),
    usage: body?.usage,
    error: body?.error,
  }));
  return res.ok;
}

async function testTTS(label, text, languageCode, speaker) {
  const t0 = Date.now();
  const res = await fetch(`${BASE}/text-to-speech`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      text,
      language_code: languageCode,
      model: process.env.SARVAM_TTS_MODEL || "bulbul:v4-flash",
      speaker,
      output_audio_codec: "mp3",
      pace: 1.0,
    }),
  });
  const body = await res.json();
  const b64 = body?.audios?.[0];
  console.log(`[3] TTS ${label} (${res.status}) ${Date.now() - t0}ms:`, JSON.stringify({
    speaker,
    languageCode,
    audioBytes: b64 ? Buffer.from(b64, "base64").length : 0,
    error: res.ok ? undefined : body,
  }));
  return b64 ? Buffer.from(b64, "base64") : null;
}

async function testSTT(audioBuf) {
  const t0 = Date.now();
  const form = new FormData();
  form.append("file", new Blob([audioBuf], { type: "audio/mpeg" }), "smoke.mp3");
  form.append("model", process.env.SARVAM_STT_MODEL || "saaras:v4");
  form.append("mode", "codemix");
  form.append("language_code", "unknown");

  const res = await fetch(`${BASE}/speech-to-text`, {
    method: "POST",
    headers: { "api-subscription-key": API_KEY },
    body: form,
  });
  const body = await res.json();
  console.log(`[4] STT round-trip (${res.status}) ${Date.now() - t0}ms:`, JSON.stringify(body));
  return res.ok;
}

async function main() {
  await testRoleplay();
  await testEvalStrictSchema();
  const enAudio = await testTTS("en-IN", "Hi, I need wired earphones under five hundred rupees.", "en-IN", process.env.SARVAM_EN_VOICE || "simran_en_customer");
  await testTTS("kn-IN", "ಚೆನ್ನಾಗಿ ಮಾತನಾಡಿದ್ದೀರಿ. ಮುಂದಿನ ಬಾರಿ ಬಜೆಟ್ ಕೇಳಿ.", "kn-IN", process.env.SARVAM_KN_VOICE || "shubh_enhi_ads");
  if (enAudio) {
    await testSTT(enAudio);
  }
}

main().catch((err) => {
  console.error("Smoke test failed:", err.message);
  process.exit(1);
});
