import { hindiOrdinal } from "./hindiNumbers";
import { REQUIRED_FIELDS, SYMPTOM_LABELS, type Extracted, type FieldKey, type VisitForm } from "./types";

export function mergeForm(form: VisitForm, ex: Extracted): { form: VisitForm; changed: FieldKey[] } {
  const next: VisitForm = { ...form, symptoms: [...form.symptoms] };
  const changed: FieldKey[] = [];
  for (const [k, v] of Object.entries(ex) as Array<[FieldKey, unknown]>) {
    if (v === undefined || v === null) continue;
    if (k === "symptoms") {
      const add = (v as string[]).filter((s) => !next.symptoms.includes(s));
      if (add.length) {
        next.symptoms.push(...add);
        changed.push(k);
      }
      continue;
    }
    if ((next as unknown as Record<string, unknown>)[k] !== v) {
      (next as unknown as Record<string, unknown>)[k] = v;
      changed.push(k);
    }
  }
  return { form: next, changed };
}

export function missingRequired(form: VisitForm): FieldKey[] {
  return REQUIRED_FIELDS.filter((k) => form[k] === null);
}

export const MISSING_PROMPTS: Record<string, string> = {
  weight_kg: "वज़न दर्ज नहीं है। वज़न कितना है?",
  household_illness: "घर में कोई और बीमार है?",
  tt_vaccine_status: "टीटी टीका लगा या नहीं?",
};

export function readBack(f: VisitForm): string {
  const parts: string[] = [];
  if (f.name) parts.push(f.name);
  if (f.age) parts.push(`${f.age} साल`);
  if (f.pregnancy_month) parts.push(`${hindiOrdinal(f.pregnancy_month)} महीना`);
  if (f.bp_systolic && f.bp_diastolic) parts.push(`BP ${f.bp_systolic}/${f.bp_diastolic}`);
  if (f.weight_kg) parts.push(`वज़न ${f.weight_kg} किलो`);
  for (const s of f.symptoms) parts.push(SYMPTOM_LABELS[s]?.hi ?? s);
  if (f.iron_tablets_given !== null) parts.push(f.iron_tablets_given ? "आयरन दी" : "आयरन नहीं दी");
  if (f.tt_vaccine_status) parts.push(`टीटी: ${f.tt_vaccine_status}`);
  if (f.household_illness) parts.push(f.household_illness === "None" ? "घर में कोई बीमार नहीं" : `घर में: ${f.household_illness}`);
  return `${parts.join(", ")}। सही है?`;
}
