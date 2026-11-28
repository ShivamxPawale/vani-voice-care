import type { Extracted } from "./types";

export interface Implausible {
  fields: Extracted;
  promptHi: string;
}

const bpOk = (n: number) => n >= 60 && n <= 250;

/** Split extracted values into accepted and implausible ones (which need confirmation). */
export function guard(ex: Extracted): { accepted: Extracted; rejected: Implausible[] } {
  const accepted: Extracted = { ...ex };
  const rejected: Implausible[] = [];
  if (ex.bp_systolic != null || ex.bp_diastolic != null) {
    const s = ex.bp_systolic ?? 0;
    const d = ex.bp_diastolic ?? 0;
    if (!bpOk(s) || !bpOk(d) || d >= s) {
      delete accepted.bp_systolic;
      delete accepted.bp_diastolic;
      rejected.push({
        fields: { bp_systolic: s, bp_diastolic: d },
        promptHi: `BP ${s}/${d} सुना। क्या यह सही है?`,
      });
    }
  }
  if (ex.weight_kg != null && (ex.weight_kg < 30 || ex.weight_kg > 150)) {
    delete accepted.weight_kg;
    rejected.push({ fields: { weight_kg: ex.weight_kg }, promptHi: `वज़न ${ex.weight_kg} किलो सुना। क्या यह सही है?` });
  }
  if (ex.pregnancy_month != null && (ex.pregnancy_month < 1 || ex.pregnancy_month > 10)) {
    delete accepted.pregnancy_month;
    rejected.push({ fields: { pregnancy_month: ex.pregnancy_month }, promptHi: `${ex.pregnancy_month} महीना सुना। क्या यह सही है?` });
  }
  if (ex.age != null && (ex.age < 13 || ex.age > 55)) {
    delete accepted.age;
    rejected.push({ fields: { age: ex.age }, promptHi: `उम्र ${ex.age} साल सुना। क्या यह सही है?` });
  }
  return { accepted, rejected };
}

/** Values the user explicitly confirmed are still never saved if physically impossible. */
export function hardInvalid(ex: Extracted): boolean {
  return (ex.weight_kg != null && ex.weight_kg < 30) ||
    (ex.bp_systolic != null && (ex.bp_systolic > 250 || ex.bp_systolic < 60)) ||
    (ex.bp_diastolic != null && (ex.bp_diastolic > 250 || ex.bp_diastolic < 30));
}
