export type FieldKey =
  | "name"
  | "age"
  | "pregnancy_month"
  | "bp_systolic"
  | "bp_diastolic"
  | "weight_kg"
  | "symptoms"
  | "iron_tablets_given"
  | "tt_vaccine_status"
  | "next_visit_date"
  | "household_illness";

export interface VisitForm {
  name: string | null;
  age: number | null;
  pregnancy_month: number | null;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  weight_kg: number | null;
  symptoms: string[];
  iron_tablets_given: boolean | null;
  tt_vaccine_status: string | null;
  next_visit_date: string | null;
  household_illness: string | null;
}

export type Extracted = Partial<VisitForm>;

export interface DangerFlag {
  id: string;
  label_hi: string;
  label_en: string;
}

export interface SavedVisit {
  id: string;
  savedAt: string;
  form: VisitForm;
  flags: DangerFlag[];
  mock?: boolean;
}

export const emptyForm = (): VisitForm => ({
  name: null,
  age: null,
  pregnancy_month: null,
  bp_systolic: null,
  bp_diastolic: null,
  weight_kg: null,
  symptoms: [],
  iron_tablets_given: null,
  tt_vaccine_status: null,
  next_visit_date: null,
  household_illness: null,
});

export const FIELD_LABELS: Record<FieldKey, { hi: string; en: string }> = {
  name: { hi: "नाम", en: "name" },
  age: { hi: "उम्र", en: "age" },
  pregnancy_month: { hi: "गर्भ का महीना", en: "pregnancy_month" },
  bp_systolic: { hi: "BP ऊपर", en: "bp_systolic" },
  bp_diastolic: { hi: "BP नीचे", en: "bp_diastolic" },
  weight_kg: { hi: "वज़न (किलो)", en: "weight_kg" },
  symptoms: { hi: "लक्षण", en: "symptoms" },
  iron_tablets_given: { hi: "आयरन की गोली", en: "iron_tablets_given" },
  tt_vaccine_status: { hi: "टीटी टीका", en: "tt_vaccine_status" },
  next_visit_date: { hi: "अगली विज़िट", en: "next_visit_date" },
  household_illness: { hi: "घर में बीमारी", en: "household_illness" },
};

export const SYMPTOM_LABELS: Record<string, { hi: string; en: string }> = {
  swelling: { hi: "पैरों में सूजन", en: "swelling" },
  bleeding: { hi: "खून आना", en: "bleeding" },
  no_fetal_movement: { hi: "बच्चा नहीं हिल रहा", en: "no fetal movement" },
  headache: { hi: "सिर दर्द", en: "headache" },
  blurred_vision: { hi: "धुंधला दिखना", en: "blurred vision" },
  fever: { hi: "बुखार", en: "fever" },
  vomiting: { hi: "उल्टी", en: "vomiting" },
  abdominal_pain: { hi: "पेट दर्द", en: "abdominal pain" },
};

export const REQUIRED_FIELDS: FieldKey[] = ["weight_kg", "household_illness", "tt_vaccine_status"];
