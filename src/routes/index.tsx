import { setMuted } from "@/lib/vani/audio";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { SupervisorView } from "@/components/vani/SupervisorView";
import { VisitScreen } from "@/components/vani/VisitScreen";
import { hasApiKey } from "@/lib/vani/extract";
import { loadVisits } from "@/lib/vani/storage";
import type { SavedVisit } from "@/lib/vani/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vani — Voice antenatal visit logger" },
      { name: "description", content: "Voice-first Hindi/Hinglish antenatal visit logger for ASHA and Anganwadi workers." },
      { property: "og:title", content: "Vani — Voice antenatal visit logger" },
      { property: "og:description", content: "Records visits by voice and flags danger signs. Never diagnoses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [tab, setTab] = useState<"visit" | "supervisor">("visit");
  useEffect(() => setMuted(tab !== "visit"), [tab]);
  const [visits, setVisits] = useState<SavedVisit[]>([]);
  useEffect(() => setVisits(loadVisits()), []);

  const tabCls = (on: boolean) =>
    `flex-1 min-h-14 rounded-xl px-2 text-base font-bold leading-tight transition ${on ? "bg-primary text-primary-foreground" : "text-foreground"}`;

  return (
    <div className="min-h-screen bg-frame sm:py-6">
      <div className="mx-auto flex min-h-screen max-w-md flex-col bg-background sm:min-h-[calc(100vh-3rem)] sm:rounded-3xl sm:border-2 sm:shadow-2xl">
        <header className="sticky top-0 z-10 space-y-2 border-b-2 bg-background/95 px-4 pb-3 pt-4 backdrop-blur sm:rounded-t-3xl">
          <div className="flex items-baseline gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-primary">वाणी</h1>
            <span className="text-lg font-bold">Vani</span>
            <span className="ml-auto text-xs text-muted-foreground">records · alerts · never diagnoses</span>
          </div>
          <nav className="flex gap-1 rounded-2xl bg-secondary p-1" aria-label="Views">
            <button type="button" className={tabCls(tab === "visit")} onClick={() => setTab("visit")}>
              निरीक्षण<div className="text-xs font-medium">Visit</div>
            </button>
            <button type="button" className={tabCls(tab === "supervisor")} onClick={() => setTab("supervisor")}>
              सुपरवाइज़र<div className="text-xs font-medium">Supervisor / ANM</div>
            </button>
          </nav>
          {!hasApiKey && (
            <p className="rounded-lg bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
              API key not set — running in Local Hinglish Parser mode
            </p>
          )}
        </header>
        <main className="flex-1 px-4 py-4">
          <div className={tab === "visit" ? "" : "hidden"}>
            <VisitScreen onSaved={setVisits} onOpenSupervisor={() => setTab("supervisor")} />
          </div>
          {tab === "supervisor" && <SupervisorView visits={visits} />}
        </main>
        <footer className="sticky bottom-0 border-t-2 bg-background px-4 py-3 text-center text-sm font-semibold sm:rounded-b-3xl">
          🔒 Listening only after activation. Data stays on this device.
        </footer>
      </div>
    </div>
  );
}
