// Local rule-based Hinglish / Hindi extractor. No network, no keys.
import { normalizeNumbers } from "./hindiNumbers";
import type { Extracted, FieldKey } from "./types";

const SYMPTOM_PATTERNS: Array<[string, RegExp]> = [
  ["swelling", /soo?j[ae]n|sujan|suujan|सूजन|सुजन|swelling|swollen/],
  ["bleeding", /kh?oon|khun|bleed|खून|ख़ून|रक्तस्राव|blood/],
  [
    "no_fetal_movement",
    /(bachch?a|baccha|bacha|बच्चा|बच्चे)[^.]{0,20}(nahi|nahin|नहीं|नही)[^.]{0,6}(hil|हिल)|(nahi|nahin|नहीं)\s*(hil|हिल)|no (fetal )?movement|movement nahi/,
  ],
  ["headache", /sir ?dard|sar ?dard|सिर ?दर्द|सर ?दर्द|headache/],
  ["blurred_vision", /dhundh?la|धुंधला|blurr/],
  ["fever", /bukh?aa?r|बुखार|fever/],
  ["vomiting", /ulti|उल्टी|vomit/],
  ["abdominal_pain", /pet ?(mein )?dard|पेट ?(में )?दर्द|stomach pain|abdominal/],
];

const NEG = /(nahi|nahin|nhi|नहीं|नही|no |not )/;

const ACTIVATION = /(nir[ie]?kshan|निरीक्षण|निरिक्षण)\s*(shuru|शुरू|start)/i;
const END = /(nir[ie]?kshan|निरीक्षण|निरिक्षण|visit)\s*(kh?atam|khatm|ख़त्म|खत्म|समाप्त|end|band)/i;
// \b does not work after Devanagari letters, so end on space, punctuation or end of text.
const END_WORD = "(?=$|[\\s,.!?।])";
const YES = new RegExp("^(जी हाँ|जी हां|haan|han|ha|haa|hanji|haanji|हाँ|हां|हा|हान|जी|sahi|सही|yes|yeah|ok|okay|ओके|theek|ठीक|यस)" + END_WORD, "i");
const NO = new RegExp("^(nahi|nahin|nhi|नहीं|नही|नहि|no|नो|galat|गलत)" + END_WORD, "i");

export const isActivation = (t: string) => ACTIVATION.test(t);
export const isEndPhrase = (t: string) => END.test(t);
export const isYes = (t: string) => YES.test(t.trim());
export const isNo = (t: string) => NO.test(t.trim());

const STOP_NAMES = new Set([
  "bp", "बीपी", "pair", "iron", "tt", "haan", "nahi", "aaj", "umar", "naam", "ji", "मैं", "main",
  "visit", "nirikshan", "निरीक्षण", "ok", "theek", "ghar", "vajan", "वजन",
]);

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Extract any fields present in one utterance. `hint` biases bare answers to a checklist question. */
export function parseUtterance(raw: string, hint?: FieldKey): Extracted {
  const text = normalizeNumbers(raw).toLowerCase().replace(/\s+/g, " ").trim();
  const out: Extracted = {};

  // name
  const nameM =
    raw.match(/(?:naam|नाम|name)\s*(?:hai|है|is)?\s*[:-]?\s*([A-Za-z\u0900-\u097F]{2,})/i) ??
    raw.match(/^\s*([A-Za-z\u0900-\u097F]{3,})\s*(?:ji|जी)?\s*[,।]/);
  if (nameM?.[1] && !STOP_NAMES.has(nameM[1].toLowerCase())) out.name = cap(nameM[1]);

  // age
  const ageM =
    text.match(/(?:umar|umr|उम्र|age)\D{0,8}(\d{2})/) ?? text.match(/(\d{2})\s*(?:saal|sal|varsh|years?|साल|वर्ष)/);
  if (ageM?.[1]) out.age = Number(ageM[1]);

  // pregnancy month
  const monthM = text.match(/(\d{1,2})\s*(?:th|va|vaan|वां|वाँ|वा|st|nd|rd)?\s*(?:mahin[ae]|month|महीना|महीने|माह)/);
  if (monthM?.[1]) out.pregnancy_month = Number(monthM[1]);

  // blood pressure
  const bpM = text.match(
    /(?:bp|b\.p\.|बीपी|बी पी|blood pressure)\D{0,12}(\d{2,3})\s*(?:\/|by|bata|batta|baat|bat|baata|baad|बटा|बाटा|बात|बाट|बाद|बट|बाई|over|पर|upar|से)?\s*(\d{2,3})/,
  ) ?? text.match(/(\d{2,3})\s*(?:\/|bata|batta|baat|bat|baata|बटा|बाटा|बात|बाट|बट)\s*(\d{2,3})/);
  if (bpM?.[1] && bpM[2]) {
    out.bp_systolic = Number(bpM[1]);
    out.bp_diastolic = Number(bpM[2]);
  }

  // weight
  const wM =
    text.match(/(?:vaz?jan|wajan|vazan|weight|वजन|वज़न)\D{0,10}(\d{1,3}(?:\.\d)?)/) ??
    text.match(/(\d{1,3}(?:\.\d)?)\s*(?:kilo|kg|किलो)/);
  if (wM?.[1]) out.weight_kg = Number(wM[1]);
  else if (hint === "weight_kg") {
    const n = text.match(/\b(\d{1,3}(?:\.\d)?)\b/);
    if (n?.[1]) out.weight_kg = Number(n[1]);
  }

  // symptoms
  const symptoms: string[] = [];
  for (const [key, re] of SYMPTOM_PATTERNS) {
    if (!re.test(text)) continue;
    if (key !== "no_fetal_movement") {
      // "soojan nahi hai" -> not a symptom
      const m = text.match(re);
      const after = m ? text.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 12) : "";
      if (/^\s*(nahi|nahin|नहीं|नही)/.test(after)) continue;
    }
    symptoms.push(key);
  }
  if (symptoms.length) out.symptoms = symptoms;

  // iron
  if (/iron|आयरन|ifa|आइरन|लोहे/.test(text)) {
    const seg = text.slice(text.search(/iron|आयरन|ifa|आइरन|लोहे/));
    out.iron_tablets_given = !/(nahi|nahin|नहीं|नही|not)\s*(di|diya|दी|दिया|given|li|ली)?/.test(seg.slice(0, 40));
  }

  // TT
  const ttIdx = text.search(/\btt\b|टीटी|टी टी|टिटनेस|tetanus/);
  if (ttIdx >= 0 || hint === "tt_vaccine_status") {
    const seg = ttIdx >= 0 ? text.slice(ttIdx, ttIdx + 50) : text;
    if (/booster|बूस्टर/.test(seg)) out.tt_vaccine_status = "TT booster given";
    else if (/(\b2\b|second|dusra|doosra|दूसरा|दूसरी)/.test(seg)) out.tt_vaccine_status = "TT2 given";
    else if (/(\b1\b|first|pehla|पहला|पहली)/.test(seg)) out.tt_vaccine_status = "TT1 given";
    else if (NEG.test(seg)) out.tt_vaccine_status = "Not given";
    else if (/(lag|लग|done|given|di|दी|ho gaya|हो गया)/.test(seg)) out.tt_vaccine_status = "Given";
  }

  // next visit
  const nvM = text.match(/(\d{1,2})\s*(din|दिन|days?|hafte|हफ्ते|हफ़्ते|weeks?)/);
  if (nvM?.[1] && /(agla|agli|अगला|अगली|next|baad|बाद)/.test(text)) {
    const n = Number(nvM[1]);
    out.next_visit_date = addDays(/hafte|हफ्ते|हफ़्ते|week/.test(nvM[2] ?? "") ? n * 7 : n);
  }

  // household illness
  const aboutHouse = /(ghar|घर|parivar|परिवार|household)/.test(text);
  if ((aboutHouse && /(bimar|beemar|बीमार|illness)/.test(text)) || hint === "household_illness") {
    if (NEG.test(text) && !/(bukhar|बुखार|khansi|खांसी|tb|टीबी)/.test(text)) out.household_illness = "None";
    else if (text.length > 1 && !(hint === "household_illness" && isYes(text))) out.household_illness = raw.trim();
  }

  // a bare checklist answer only counts for household illness if nothing else was said
  if (hint === "household_illness" && !aboutHouse && Object.keys(out).length > 1) delete out.household_illness;

  return out;
}
