import type { SavedVisit } from "./types";

const KEY = "vani.visits.v1";

const MOCKS: SavedVisit[] = [
  {
    id: "mock-1", mock: true, savedAt: "2026-11-25T10:15:00.000Z",
    form: { name: "Rekha (Demo)", age: 26, pregnancy_month: 7, bp_systolic: 150, bp_diastolic: 96, weight_kg: 54,
      symptoms: ["swelling", "headache"], iron_tablets_given: true, tt_vaccine_status: "TT2 given",
      next_visit_date: "2026-12-02", household_illness: "None" },
    flags: [{ id: "high_bp_swelling", label_hi: "हाई BP के साथ सूजन", label_en: "High BP with swelling" }],
  },
  {
    id: "mock-2", mock: true, savedAt: "2026-11-24T08:40:00.000Z",
    form: { name: "Pooja (Demo)", age: 22, pregnancy_month: 5, bp_systolic: 112, bp_diastolic: 74, weight_kg: 49,
      symptoms: [], iron_tablets_given: true, tt_vaccine_status: "TT1 given",
      next_visit_date: "2026-12-08", household_illness: "Saas ko bukhar" },
    flags: [],
  },
  {
    id: "mock-3", mock: true, savedAt: "2026-11-23T12:05:00.000Z",
    form: { name: "Meena (Demo)", age: 30, pregnancy_month: 8, bp_systolic: 118, bp_diastolic: 78, weight_kg: 61,
      symptoms: ["no_fetal_movement"], iron_tablets_given: false, tt_vaccine_status: "Given",
      next_visit_date: "2026-11-26", household_illness: "None" },
    flags: [{ id: "no_fetal_movement", label_hi: "बच्चा नहीं हिल रहा", label_en: "No fetal movement" }],
  },
];

export function loadVisits(): SavedVisit[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      localStorage.setItem(KEY, JSON.stringify(MOCKS));
      return MOCKS;
    }
    return JSON.parse(raw) as SavedVisit[];
  } catch {
    return MOCKS;
  }
}

export function saveVisit(v: SavedVisit): SavedVisit[] {
  const all = [v, ...loadVisits()];
  localStorage.setItem(KEY, JSON.stringify(all));
  return all;
}
