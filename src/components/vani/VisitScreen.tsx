import { Hand, Mic, MicOff, Pause, Play, PlayCircle, RotateCcw, Square } from "lucide-react";

import { ALERT_TEXT, useVani } from "@/hooks/useVani";
import { missingRequired } from "@/lib/vani/form";
import { REQUIRED_FIELDS, type SavedVisit } from "@/lib/vani/types";

import { FormPanel } from "./FormPanel";
import { Transcript } from "./Transcript";
import { VolumeMeter } from "./VolumeMeter";

const DEMO_ANSWERS: Record<string, string> = {
  weight_kg: "vajan athavan kilo",
  household_illness: "ghar mein koi bimar nahi hai",
  tt_vaccine_status: "TT dusra lag gaya",
};

export function VisitScreen({ onSaved, onOpenSupervisor }: { onSaved: (v: SavedVisit[]) => void; onOpenSupervisor: () => void }) {
  const v = useVani(onSaved);
  const s = v.state;

  const bigBtn = "flex min-h-14 items-center justify-center gap-2 rounded-2xl px-4 text-lg font-bold transition active:scale-95";

  if (s.phase === "ready") {
    return (
      <div className="flex flex-col items-center gap-6 py-4 text-center">
        <div className="w-full rounded-2xl border-2 border-primary/40 bg-primary/10 p-4 text-lg font-bold">
          परिवार से अनुमति लें
          <div className="text-sm font-medium text-muted-foreground">(Ask the family's permission)</div>
        </div>
        <button
          type="button"
          onClick={() => void v.startListening()}
          className="flex h-56 w-56 flex-col items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground shadow-mic transition active:scale-95"
        >
          <Mic className="h-20 w-20" strokeWidth={2.2} />
          <span className="px-6 text-xl font-bold leading-tight">निरीक्षण शुरू करें बोलें</span>
          <span className="text-sm opacity-90">(Tap & say to start)</span>
        </button>
        {!v.supported && (
          <p className="text-sm text-muted-foreground">
            इस ब्राउज़र में आवाज़ पहचान नहीं है — Chrome इस्तेमाल करें या Demo Mode चलाएँ।
          </p>
        )}
        <button type="button" onClick={() => void v.runDemo()} className={`${bigBtn} w-full border-2 border-foreground bg-secondary text-secondary-foreground`}>
          <PlayCircle className="h-6 w-6" /> Demo Mode (No Mic)
        </button>
      </div>
    );
  }

  const listeningLabel = s.paused ? "रुका हुआ (Paused)" : s.demo ? "Demo चल रहा है" : s.micOn ? "सुन रहा है (Listening)" : "माइक बंद";

  return (
    <div className="space-y-3 pb-2">
      {s.flags.length > 0 && (
        <div role="alert" className="rounded-2xl border-4 border-destructive bg-destructive p-4 text-destructive-foreground">
          <div className="text-xl font-extrabold leading-tight">{ALERT_TEXT}</div>
          <ul className="mt-2 list-disc pl-5 text-base font-semibold">
            {s.flags.map((f) => (
              <li key={f.id}>{f.label_hi} ({f.label_en})</li>
            ))}
          </ul>
        </div>
      )}

      {s.prompt && (
        <div aria-live="polite" className="rounded-2xl bg-foreground p-4 text-xl font-bold leading-snug text-background">
          <span className="mr-2 text-xs font-medium uppercase tracking-wide opacity-70">Vani</span>
          {s.prompt}
        </div>
      )}

      {s.pending && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => v.answerPending(true)} className={`${bigBtn} bg-success text-success-foreground`}>हाँ, सही</button>
          <button type="button" onClick={() => v.answerPending(false)} className={`${bigBtn} bg-secondary`}>नहीं, दोबारा</button>
        </div>
      )}

      {s.phase === "awaiting_activation" && (
        <div className="space-y-3 rounded-2xl border-2 border-dashed border-primary p-4 text-center">
          <p className="text-lg font-bold">“निरीक्षण शुरू करें” बोलिए</p>
          <p className="text-sm text-muted-foreground">Nothing is recorded until the activation phrase.</p>
          <button type="button" onClick={v.activate} className={`${bigBtn} w-full bg-primary text-primary-foreground`}>
            <Play className="h-5 w-5" /> टैप करके शुरू करें (Tap to start)
          </button>
        </div>
      )}

      {s.phase !== "awaiting_activation" && s.phase !== "saved" && (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
              {s.paused ? <MicOff className="h-4 w-4 shrink-0" /> : <Mic className="h-4 w-4 shrink-0 text-success" />}
              <span className="truncate">{listeningLabel}</span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">{phaseLabel(s.phase)}</span>
          </div>
          <VolumeMeter stream={v.stream} simulate={s.demo && !s.paused} />
          <Transcript segments={s.transcript} interim={s.interim} onEdit={(a, b, c) => void v.editWord(a, b, c)} />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => v.setPaused(!s.paused)}
              className={`${bigBtn} border-2 border-foreground ${s.paused ? "bg-warning text-warning-foreground" : "bg-card"}`}
            >
              {s.paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
              {s.paused ? "चालू (Resume)" : "रोकें (Pause)"}
            </button>
            <button
              type="button"
              onPointerDown={() => v.setPtt(true)}
              onPointerUp={() => v.setPtt(false)}
              onPointerLeave={() => v.setPtt(false)}
              className={`${bigBtn} border-2 border-foreground ${s.ptt ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              <Hand className="h-5 w-5" /> दबाकर बोलें
              <span className="sr-only">Push to talk</span>
            </button>
          </div>
          <TypeBox onSubmit={v.submitText} />
        </>
      )}

      {s.phase === "checklist" && s.checklistField && (
        <div className="space-y-2 rounded-2xl border-2 border-warning bg-warning/15 p-3">
          <p className="font-bold">छूटी जाँच (Missing checks): {missingRequired(s.form).length}</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => v.submitText(DEMO_ANSWERS[s.checklistField ?? ""] ?? "")}
              className={`${bigBtn} bg-secondary text-base`}
            >
              Demo answer
            </button>
            <button type="button" onClick={v.skipChecklist} className={`${bigBtn} bg-card text-base border-2`}>
              छोड़ें (Skip)
            </button>
          </div>
        </div>
      )}

      {s.phase === "readback" && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={v.confirmSave} className={`${bigBtn} bg-success text-success-foreground`}>हाँ — सहेजें (Confirm)</button>
          <button type="button" onClick={v.rejectReadback} className={`${bigBtn} bg-secondary`}>नहीं — सुधारें</button>
        </div>
      )}

      {s.phase === "saved" && (
        <div className="space-y-3 rounded-2xl border-4 border-success bg-success/15 p-4 text-center">
          <p className="text-2xl font-extrabold">सहेजा गया (Saved)</p>
          <button type="button" onClick={onOpenSupervisor} className={`${bigBtn} w-full bg-primary text-primary-foreground`}>
            Supervisor / ANM में देखें
          </button>
        </div>
      )}

      <FormPanel form={s.form} flash={s.flash} amber={s.amber} required={REQUIRED_FIELDS} />

      <div className="grid grid-cols-2 gap-2">
        {s.phase === "capture" && (
          <button type="button" onClick={v.endVisit} className={`${bigBtn} bg-foreground text-background`}>
            <Square className="h-5 w-5" /> निरीक्षण खत्म (End Visit)
          </button>
        )}
        <button type="button" onClick={v.reset} className={`${bigBtn} border-2 bg-card text-base ${s.phase === "capture" ? "" : "col-span-2"}`}>
          <RotateCcw className="h-5 w-5" /> नई विज़िट (New)
        </button>
      </div>
    </div>
  );
}

function phaseLabel(p: string) {
  return { capture: "Step 2 · Live capture", checklist: "Step 5 · Checklist", readback: "Step 6 · Read-back" }[p] ?? "";
}

function TypeBox({ onSubmit }: { onSubmit: (t: string) => void }) {
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const input = e.currentTarget.elements.namedItem("say") as HTMLInputElement;
        if (input.value.trim()) onSubmit(input.value);
        input.value = "";
      }}
    >
      <input
        name="say"
        aria-label="Type what was said"
        placeholder="या यहाँ लिखें (or type)…"
        className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-input bg-background px-3 text-base"
      />
      <button type="submit" className="min-h-12 shrink-0 rounded-xl bg-primary px-4 font-bold text-primary-foreground">भेजें</button>
    </form>
  );
}
