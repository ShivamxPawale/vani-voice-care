// Vani visit state machine: ready -> awaiting_activation -> capture -> checklist -> readback -> saved.
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { chime, isSpeaking, speak } from "@/lib/vani/audio";
import { extractFields } from "@/lib/vani/extract";
import { mergeForm, missingRequired, MISSING_PROMPTS, readBack } from "@/lib/vani/form";
import { isActivation, isEndPhrase, isNo, isYes } from "@/lib/vani/parser";
import { guard, hardInvalid, type Implausible } from "@/lib/vani/plausibility";
import { checkDanger } from "@/lib/vani/rules";
import { saveVisit } from "@/lib/vani/storage";
import { emptyForm, type DangerFlag, type Extracted, type FieldKey, type SavedVisit, type VisitForm } from "@/lib/vani/types";

export type Phase = "ready" | "awaiting_activation" | "capture" | "checklist" | "readback" | "saved";

export interface Segment {
  id: number;
  text: string;
  low: boolean;
}

interface Machine {
  phase: Phase;
  form: VisitForm;
  flash: Partial<Record<FieldKey, number>>;
  amber: FieldKey[];
  transcript: Segment[];
  interim: string;
  prompt: string;
  pending: Implausible | null;
  flags: DangerFlag[];
  alerted: string[];
  checklistField: FieldKey | null;
  paused: boolean;
  ptt: boolean;
  demo: boolean;
  micOn: boolean;
}

const initial = (): Machine => ({
  phase: "ready",
  form: emptyForm(),
  flash: {},
  amber: [],
  transcript: [],
  interim: "",
  prompt: "",
  pending: null,
  flags: [],
  alerted: [],
  checklistField: null,
  paused: false,
  ptt: false,
  demo: false,
  micOn: false,
});

export const ALERT_TEXT = "रेफर करें / फॉलो-अप ज़रूरी (Refer or follow up) — Vani diagnose nahi karta.";
const ALERT_SPOKEN = "ध्यान दें। रेफर करें या फॉलो-अप ज़रूरी है। वाणी निदान नहीं करती।";

const DEMO_SCRIPT = [
  "निरीक्षण शुरू करें",
  "Sunita, umar chaubees saal, aathva mahina",
  "BP teen sau bata nabbe",
  "nahi",
  "BP ek sau chalees bata nabbe",
  "pair mein soojan hai",
  "iron ki goli di",
  "agla visit pandrah din baad",
  "nirikshan khatam",
  "vajan athavan kilo",
  "ghar mein koi bimar nahi hai",
  "TT dusra lag gaya",
  "haan",
];

type SR = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((ev?: { error?: string }) => void) | null;
};

function getSR(): (new () => SR) | null {
  const w = window as unknown as Record<string, unknown>;
  return ((w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]) as (new () => SR) | undefined) ?? null;
}

export function useVani(onSaved: (all: SavedVisit[]) => void) {
  const m = useRef<Machine>(initial());
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const recRef = useRef<SR | null>(null);
  const segId = useRef(0);
  const demoRun = useRef(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => setSupported(!!getSR()), []);

  const set = useCallback((patch: Partial<Machine>) => {
    Object.assign(m.current, patch);
    bump();
  }, []);

  const say = useCallback(
    (text: string, shown?: string) => {
      set({ prompt: shown ?? text });
      void speak(text);
    },
    [set],
  );

  const apply = useCallback(
    (ex: Extracted, markAmber: boolean) => {
      const { form, changed } = mergeForm(m.current.form, ex);
      if (!changed.length) return;
      const now = Date.now();
      const flash = { ...m.current.flash };
      changed.forEach((k) => (flash[k] = now));
      const amber = markAmber
        ? Array.from(new Set([...m.current.amber, ...changed]))
        : m.current.amber.filter((k) => !changed.includes(k));
      const flags = checkDanger(form);
      const fresh = flags.filter((f) => !m.current.alerted.includes(f.id));
      set({ form, flash, amber, flags, alerted: [...m.current.alerted, ...fresh.map((f) => f.id)] });
      if (fresh.length) void speak(ALERT_SPOKEN);
    },
    [set],
  );

  const goReadback = useCallback(() => {
    set({ phase: "readback", checklistField: null });
    say(readBack(m.current.form));
  }, [set, say]);

  const askNextMissing = useCallback(() => {
    const missing = missingRequired(m.current.form);
    const first = missing[0];
    if (!first) return goReadback();
    set({ phase: "checklist", checklistField: first });
    say(MISSING_PROMPTS[first] ?? first);
  }, [set, say, goReadback]);

  const startChecklist = useCallback(() => {
    const missing = missingRequired(m.current.form);
    if (!missing.length) return goReadback();
    const first = missing[0]!;
    set({ phase: "checklist", checklistField: first });
    const all = missing.map((k) => MISSING_PROMPTS[k]).join(" ");
    say(all, MISSING_PROMPTS[first]);
  }, [set, say, goReadback]);

  const activate = useCallback(() => {
    chime();
    set({ phase: "capture" });
    say("ठीक है, बोलिए");
  }, [set, say]);

  const confirmSave = useCallback(() => {
    const visit: SavedVisit = {
      id: `v-${Date.now()}`,
      savedAt: new Date().toISOString(),
      form: m.current.form,
      flags: checkDanger(m.current.form),
    };
    onSaved(saveVisit(visit));
    set({ phase: "saved" });
    say("सहेजा गया", "सहेजा गया (Saved)");
  }, [onSaved, set, say]);

  const ingest = useCallback(
    async (ex: Extracted) => {
      const { accepted, rejected } = guard(ex);
      apply(accepted, false);
      const first = rejected[0];
      if (first) {
        set({ pending: first });
        say(first.promptHi);
      }
      return rejected.length === 0;
    },
    [apply, set, say],
  );

  const handleUtterance = useCallback(
    async (raw: string, confidence = 1) => {
      const text = raw.trim();
      if (!text) return;
      const st = m.current;
      set({ interim: "" });
      if (st.phase === "ready" || st.phase === "saved") return;
      if (st.phase === "awaiting_activation") {
        if (isActivation(text)) activate();
        return; // nothing stored before activation
      }
      const low = confidence > 0 && confidence < 0.45;
      set({ transcript: [...st.transcript, { id: ++segId.current, text, low }] });
      if (low) return say("आवाज़ साफ़ नहीं है, दोबारा बोलिए");

      if (st.pending) {
        const pending = st.pending;
        set({ pending: null });
        if (isYes(text)) {
          if (hardInvalid(pending.fields)) return say("यह मान संभव नहीं है, सहेजा नहीं गया। दोबारा बोलिए।");
          apply(pending.fields, true);
          return say("ठीक है, दर्ज किया।");
        }
        if (isNo(text) && text.split(/\s+/).length <= 2) return say("ठीक है, दोबारा बोलिए।");
      }

      if (st.phase === "capture") {
        if (isEndPhrase(text)) return startChecklist();
        const { data } = await extractFields(text);
        await ingest(data);
        return;
      }
      if (st.phase === "checklist") {
        if (isEndPhrase(text)) return goReadback();
        const { data } = await extractFields(text, st.checklistField ?? undefined);
        const ok = await ingest(data);
        if (ok) askNextMissing();
        return;
      }
      if (st.phase === "readback") {
        if (isYes(text)) return confirmSave();
        if (isNo(text)) {
          const rest = text.replace(/^\S+[,\s]*/, "");
          if (rest) {
            const { data } = await extractFields(rest);
            const { accepted } = guard(data);
            apply(accepted, true);
            return goReadback();
          }
          set({ phase: "capture" });
          return say("ठीक है, सुधार बोलिए। फिर “निरीक्षण खत्म” बोलिए।");
        }
        say("कृपया 'हाँ' या 'नहीं' बोलिए। " + readBack(m.current.form));
      }
    },
    [set, say, activate, apply, ingest, startChecklist, goReadback, askNextMissing, confirmSave],
  );

  const handleRef = useRef(handleUtterance);
  handleRef.current = handleUtterance;

  const stopListening = useCallback(() => {
    const rec = recRef.current;
    recRef.current = null;
    rec?.stop();
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
    set({ micOn: false });
  }, [stream, set]);

  const startListening = useCallback(async () => {
    const Ctor = getSR();
    if (!Ctor) {
      set({ prompt: "इस ब्राउज़र में आवाज़ पहचान नहीं है — Demo Mode या बटन इस्तेमाल करें।" });
      activate();
      return;
    }
    // On phones the mic can't be shared: an open meter stream blocks speech recognition.
    const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    if (!mobile) {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        setStream(s);
      } catch {
        /* meter unavailable; recognition may still work */
      }
    }
    const rec = new Ctor();
    rec.lang = "hi-IN";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      const st = m.current;
      if (isSpeaking() || (st.paused && !st.ptt)) return;
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const alt = r?.[0];
        if (!r || !alt) continue;
        if (r.isFinal) void handleRef.current(alt.transcript, alt.confidence);
        else interim += alt.transcript;
      }
      if (st.phase !== "awaiting_activation") set({ interim });
    };
    rec.onend = () => {
      if (recRef.current === rec) {
        try {
          rec.start();
        } catch {
          /* already started */
        }
      }
    };
    rec.onerror = (ev?: { error?: string }) => {
      const err = ev?.error;
      if (err === "not-allowed" || err === "service-not-allowed") {
        recRef.current = null;
        set({ micOn: false, prompt: "माइक की अनुमति नहीं मिली — ब्राउज़र सेटिंग में माइक चालू करें (Allow microphone)." });
      } else if (err === "network") {
        set({ prompt: "आवाज़ पहचान के लिए इंटरनेट चाहिए (Speech needs internet)." });
      }
    };
    recRef.current = rec;
    rec.start();
    set({ phase: "awaiting_activation", micOn: true, prompt: "“निरीक्षण शुरू करें” बोलिए" });
  }, [set, activate]);

  const runDemo = useCallback(async () => {
    const run = ++demoRun.current;
    stopListening();
    Object.assign(m.current, initial());
    set({ demo: true, phase: "awaiting_activation", prompt: "Demo: “निरीक्षण शुरू करें”" });
    for (const line of DEMO_SCRIPT) {
      await new Promise((r) => setTimeout(r, 1400));
      // wait for Vani to finish speaking
      while (isSpeaking() && demoRun.current === run) await new Promise((r) => setTimeout(r, 200));
      if (demoRun.current !== run) return;
      await new Promise((r) => setTimeout(r, 600));
      if (demoRun.current !== run) return;
      set({ interim: line });
      await new Promise((r) => setTimeout(r, 700));
      await handleRef.current(line, 0.92);
    }
    set({ demo: false });
  }, [set, stopListening]);

  const reset = useCallback(() => {
    demoRun.current++;
    stopListening();
    window.speechSynthesis?.cancel();
    Object.assign(m.current, initial());
    bump();
  }, [stopListening]);

  const editWord = useCallback(
    async (segmentId: number, wordIdx: number, word: string) => {
      const seg = m.current.transcript.find((s) => s.id === segmentId);
      if (!seg) return;
      const words = seg.text.split(/\s+/);
      words[wordIdx] = word;
      const text = words.join(" ");
      set({ transcript: m.current.transcript.map((s) => (s.id === segmentId ? { ...s, text, low: false } : s)) });
      const { data } = await extractFields(text);
      const { accepted, rejected } = guard(data);
      apply(accepted, true);
      if (rejected[0]) {
        set({ pending: rejected[0] });
        say(rejected[0].promptHi);
      }
    },
    [set, apply, say],
  );

  useEffect(() => () => {
    demoRun.current++;
    recRef.current?.stop();
  }, []);

  return {
    state: m.current,
    stream,
    supported,
    startListening,
    activate,
    runDemo,
    reset,
    endVisit: startChecklist,
    confirmSave,
    rejectReadback: () => {
      set({ phase: "capture" });
      say("ठीक है, सुधार बोलिए। फिर “निरीक्षण खत्म” बोलिए।");
    },
    skipChecklist: goReadback,
    answerPending: (yes: boolean) => void handleUtterance(yes ? "haan" : "nahi"),
    submitText: (t: string) => void handleUtterance(t),
    setPaused: (paused: boolean) => set({ paused }),
    setPtt: (ptt: boolean) => set({ ptt }),
    editWord,
  };
}
