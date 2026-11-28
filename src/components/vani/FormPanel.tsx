import { FIELD_LABELS, SYMPTOM_LABELS, type FieldKey, type VisitForm } from "@/lib/vani/types";

const ORDER: FieldKey[] = [
  "name", "age", "pregnancy_month", "bp_systolic", "weight_kg", "symptoms",
  "iron_tablets_given", "tt_vaccine_status", "next_visit_date", "household_illness",
];

function display(form: VisitForm, k: FieldKey): string | null {
  if (k === "bp_systolic") {
    return form.bp_systolic && form.bp_diastolic ? `${form.bp_systolic}/${form.bp_diastolic}` : null;
  }
  if (k === "symptoms") return form.symptoms.length ? form.symptoms.map((s) => SYMPTOM_LABELS[s]?.hi ?? s).join(", ") : null;
  if (k === "iron_tablets_given") return form.iron_tablets_given === null ? null : form.iron_tablets_given ? "हाँ (Yes)" : "नहीं (No)";
  if (k === "household_illness" && form.household_illness === "None") return "कोई नहीं (None)";
  const v = form[k];
  return v === null || v === undefined ? null : String(v);
}

export function FormPanel({
  form, flash, amber, required,
}: { form: VisitForm; flash: Partial<Record<FieldKey, number>>; amber: FieldKey[]; required: FieldKey[] }) {
  const now = Date.now();
  return (
    <div className="grid grid-cols-2 gap-2">
      {ORDER.map((k) => {
        const val = display(form, k);
        const isFlash = (flash[k] ?? 0) > now - 1500 || (k === "bp_systolic" && (flash.bp_diastolic ?? 0) > now - 1500);
        const isAmber = amber.includes(k) || (k === "bp_systolic" && amber.includes("bp_diastolic"));
        const label = k === "bp_systolic" ? { hi: "BP", en: "bp_systolic / bp_diastolic" } : FIELD_LABELS[k];
        const wide = k === "symptoms" || k === "household_illness";
        return (
          <div
            key={`${k}-${flash[k] ?? 0}`}
            className={`rounded-xl border-2 p-3 ${wide ? "col-span-2" : ""} ${
              isAmber ? "border-warning bg-warning/15" : val ? "border-success/50 bg-card" : "border-border bg-card"
            } ${isFlash ? "animate-field-flash" : ""}`}
          >
            <div className="text-base font-bold leading-tight">{label.hi}</div>
            <div className="text-[11px] text-muted-foreground">
              {label.en}
              {required.includes(k) && " • required"}
              {isAmber && " • check"}
            </div>
            <div className={`mt-1 text-lg font-semibold ${val ? "text-foreground" : "text-muted-foreground/60"}`}>
              {val ?? "—"}
            </div>
          </div>
        );
      })}
    </div>
  );
}
