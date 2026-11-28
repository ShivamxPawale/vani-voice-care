import { useState } from "react";

import type { Segment } from "@/hooks/useVani";

export function Transcript({
  segments, interim, onEdit,
}: { segments: Segment[]; interim: string; onEdit: (seg: number, idx: number, word: string) => void }) {
  const [editing, setEditing] = useState<{ seg: number; idx: number; value: string } | null>(null);

  return (
    <div className="max-h-48 min-h-20 overflow-y-auto rounded-xl border-2 border-border bg-card p-3 text-lg leading-relaxed">
      {segments.length === 0 && !interim && (
        <p className="text-base text-muted-foreground">बोलना शुरू करें… (Live transcript — tap a word to correct)</p>
      )}
      {segments.map((s) => (
        <p key={s.id} className={s.low ? "text-warning-foreground opacity-70" : ""}>
          {s.text.split(/\s+/).map((w, i) =>
            editing && editing.seg === s.id && editing.idx === i ? (
              <form
                key={i}
                className="inline"
                onSubmit={(e) => {
                  e.preventDefault();
                  onEdit(s.id, i, editing.value);
                  setEditing(null);
                }}
              >
                <input
                  autoFocus
                  aria-label="Correct word"
                  value={editing.value}
                  onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                  onBlur={() => setEditing(null)}
                  className="w-28 rounded border-2 border-warning bg-background px-1"
                />{" "}
              </form>
            ) : (
              <button
                key={i}
                type="button"
                onClick={() => setEditing({ seg: s.id, idx: i, value: w })}
                className="rounded px-0.5 hover:bg-accent focus-visible:bg-accent"
              >
                {w}{" "}
              </button>
            ),
          )}
        </p>
      ))}
      {interim && <p className="italic text-muted-foreground">{interim}</p>}
    </div>
  );
}
