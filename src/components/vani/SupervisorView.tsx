import { AlertTriangle } from "lucide-react";

import { toRoman } from "@/lib/vani/translit";
import { SYMPTOM_LABELS, type SavedVisit } from "@/lib/vani/types";

export function SupervisorView({ visits }: { visits: SavedVisit[] }) {
  const sorted = [...visits].sort((a, b) => b.flags.length - a.flags.length || b.savedAt.localeCompare(a.savedAt));
  const flagged = visits.filter((v) => v.flags.length).length;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Stat n={visits.length} hi="कुल विज़िट" en="Total visits" />
        <Stat n={flagged} hi="हाई-रिस्क" en="High-risk flags" danger />
      </div>
      {sorted.map((v) => (
        <article
          key={v.id}
          className={`rounded-2xl border-2 p-4 ${v.flags.length ? "border-destructive bg-destructive/10" : "border-border bg-card"}`}
        >
          {v.flags.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1">
              {v.flags.map((f) => (
                <span key={f.id} className="inline-flex items-center gap-1 rounded-full bg-destructive px-2 py-1 text-xs font-bold text-destructive-foreground">
                  <AlertTriangle className="h-3 w-3" /> {f.label_hi} · {f.label_en}
                </span>
              ))}
            </div>
          )}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2">
            <h3 className="truncate text-xl font-bold">{v.form.name ? toRoman(v.form.name) : "—"}</h3>
            <time className="text-xs text-muted-foreground">{new Date(v.savedAt).toLocaleDateString("en-IN")}</time>
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
            <Row k="महीना / month" val={v.form.pregnancy_month} />
            <Row k="BP" val={v.form.bp_systolic ? `${v.form.bp_systolic}/${v.form.bp_diastolic ?? "?"}` : null} />
            <Row k="वज़न / weight" val={v.form.weight_kg ? `${v.form.weight_kg} kg` : null} />
            <Row k="आयरन / iron" val={v.form.iron_tablets_given === null ? null : v.form.iron_tablets_given ? "Yes" : "No"} />
            <Row k="TT" val={v.form.tt_vaccine_status} />
            <Row k="अगली / next" val={v.form.next_visit_date} />
            <Row k="लक्षण / symptoms" val={v.form.symptoms.map((s) => SYMPTOM_LABELS[s]?.en ?? s).join(", ") || "None"} wide />
            <Row k="घर / household" val={v.form.household_illness ? toRoman(v.form.household_illness) : null} wide />
          </dl>
          {v.mock && <p className="mt-2 text-xs text-muted-foreground">Sample record — not real patient data</p>}
        </article>
      ))}
    </div>
  );
}

function Stat({ n, hi, en, danger }: { n: number; hi: string; en: string; danger?: boolean }) {
  return (
    <div className={`rounded-2xl p-3 ${danger ? "bg-destructive text-destructive-foreground" : "bg-secondary"}`}>
      <div className="text-3xl font-extrabold">{n}</div>
      <div className="font-bold">{hi}</div>
      <div className="text-xs opacity-80">{en}</div>
    </div>
  );
}

function Row({ k, val, wide }: { k: string; val: string | number | null; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd className="font-semibold">{val ?? "—"}</dd>
    </div>
  );
}
