// CosCaption — hybrid caption generation via Firebase AI Logic.
// Draft: on-device Gemini Nano (InferenceMode.PREFER_ON_DEVICE)
// Polish: cloud Gemini (InferenceMode.ONLY_CLOUD)
// All AI inference goes through Firebase AI Logic, per hackathon rules.
// The environment panel additionally reads Chrome's built-in Prompt API
// status (LanguageModel.availability) so the user can see whether the
// on-device model is present on this device before generating.
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-ai.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const ai = getAI(app, { backend: new GoogleAIBackend() });

const MODEL = "gemini-3.8-flash";
const draftModel = getGenerativeModel(ai, {
  model: MODEL,
  mode: InferenceMode.PREFER_ON_DEVICE,
});
const cloudModel = getGenerativeModel(ai, {
  model: MODEL,
  mode: InferenceMode.ONLY_CLOUD,
});

const $ = (id) => document.getElementById(id);
const status = (msg) => ($("status").textContent = msg);

// ---- Environment panel -------------------------------------------------
async function refreshNanoState() {
  const el = $("nanoState");
  try {
    if (!("LanguageModel" in window)) {
      el.textContent = "not supported in this browser";
      el.className = "off";
      return;
    }
    const a = await LanguageModel.availability();
    // "available" | "downloadable" | "downloading" | "unavailable"
    el.textContent = a;
    el.className = a === "available" ? "ok" : a === "unavailable" ? "off" : "warn";
  } catch {
    el.textContent = "unknown";
    el.className = "warn";
  }
}
function refreshNetState() {
  const el = $("netState");
  el.textContent = navigator.onLine ? "online" : "offline";
  el.className = navigator.onLine ? "ok" : "warn";
}
window.addEventListener("online", refreshNetState);
window.addEventListener("offline", refreshNetState);
refreshNanoState();
refreshNetState();

// ---- Prompts -------------------------------------------------------------
function buildDraftPrompt(memo) {
  return [
    "You are helping a cosplay photographer write a social media post.",
    "From the shooting memo below, write:",
    "1) A short, lively caption (2-3 sentences, English).",
    "2) A line of 8-12 hashtags (mix of cosplay, photography and mood tags).",
    "Keep it natural, not salesy. Output only the caption and the hashtag line.",
    "",
    "Memo:",
    memo,
  ].join("\n");
}

function buildPolishPrompt(memo, draft) {
  const base = [
    "You are polishing a social media post for a cosplay photographer.",
    "Rewrite the draft below into a more vivid, post-ready version:",
    "keep the caption to 2-3 sentences, keep 8-12 hashtags, stay natural and not salesy.",
    "Output only the caption and the hashtag line.",
    "",
    `Shooting memo: ${memo}`,
  ];
  if (draft) base.push("", "Draft to polish:", draft);
  return base.join("\n");
}

// ---- Generation ----------------------------------------------------------
// Streaming: chunks are rendered as they arrive, which also keeps long
// cloud generations from dying on a response deadline.
async function generate(model, prompt, outEl, label) {
  outEl.textContent = "Generating…";
  status(`${label}: requesting…`);
  try {
    const { stream } = await model.generateContentStream(prompt);
    let text = "";
    for await (const chunk of stream) {
      const t = chunk.text();
      if (t) {
        text += t;
        outEl.textContent = text;
      }
    }
    if (!text) throw new Error("empty response");
    status(`${label}: done.`);
    return text;
  } catch (e) {
    outEl.textContent = `(${label} failed: ${e.message ?? e})`;
    status(`${label}: failed — see panel.`);
    return null;
  }
}

$("btnDraft").addEventListener("click", async () => {
  const memo = $("memo").value.trim();
  if (!memo) return status("Write a short memo first.");
  await generate(draftModel, buildDraftPrompt(memo), $("draftOut"), "On-device draft");
  refreshNanoState();
});

$("btnPolish").addEventListener("click", async () => {
  const memo = $("memo").value.trim();
  if (!memo) return status("Write a short memo first.");
  const draft = $("draftOut").textContent;
  const usable = draft && draft !== "—" && !draft.startsWith("(") ? draft : null;
  await generate(cloudModel, buildPolishPrompt(memo, usable), $("polishOut"), "Cloud polish");
});

$("btnSample").addEventListener("click", () => {
  $("memo").value =
    "Rooftop at sunset, original military-style costume with a long coat, low-angle shot with the city skyline behind, a little wind in the silver wig, shot on a 35mm lens.";
});

async function copyFrom(el, label) {
  const text = el.textContent;
  if (!text || text === "—") return status(`Nothing to copy from ${label} yet.`);
  try {
    await navigator.clipboard.writeText(text);
    status(`${label} copied to clipboard.`);
  } catch {
    status(`Copy failed — select the ${label} text manually.`);
  }
}
$("copyDraft").addEventListener("click", () => copyFrom($("draftOut"), "On-device draft"));
$("copyPolish").addEventListener("click", () => copyFrom($("polishOut"), "Cloud polish"));
