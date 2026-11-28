// Deterministic danger-sign engine. Rules live in src/config/dangerRules.json.
import rulesFile from "@/config/dangerRules.json";
import type { DangerFlag, VisitForm } from "./types";

type Op = ">=" | ">" | "<=" | "<" | "==";
export type Condition =
  | { all: Condition[] }
  | { any: Condition[] }
  | { field: keyof VisitForm; op: Op; value: number | string | boolean }
  | { symptom: string };

export interface DangerRule extends DangerFlag {
  when: Condition;
}

export function evaluate(cond: Condition, form: VisitForm): boolean {
  if ("all" in cond) return cond.all.every((c) => evaluate(c, form));
  if ("any" in cond) return cond.any.some((c) => evaluate(c, form));
  if ("symptom" in cond) return form.symptoms.includes(cond.symptom);
  const v = form[cond.field];
  if (v === null || v === undefined || Array.isArray(v)) return false;
  switch (cond.op) {
    case ">=": return Number(v) >= Number(cond.value);
    case ">": return Number(v) > Number(cond.value);
    case "<=": return Number(v) <= Number(cond.value);
    case "<": return Number(v) < Number(cond.value);
    case "==": return v === cond.value;
  }
}

export const DANGER_RULES = (rulesFile as { rules: DangerRule[] }).rules;

export function checkDanger(form: VisitForm, rules: DangerRule[] = DANGER_RULES): DangerFlag[] {
  return rules
    .filter((r) => evaluate(r.when, form))
    .map(({ id, label_hi, label_en }) => ({ id, label_hi, label_en }));
}
