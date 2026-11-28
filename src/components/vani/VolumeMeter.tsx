import { useEffect, useState } from "react";

import { audioCtx } from "@/lib/vani/audio";

export function VolumeMeter({ stream, simulate }: { stream: MediaStream | null; simulate: boolean }) {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    if (simulate) {
      const id = setInterval(() => setLevel(0.2 + Math.random() * 0.6), 120);
      return () => clearInterval(id);
    }
    if (!stream) {
      setLevel(0);
      return;
    }
    const ctx = audioCtx();
    const src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    let raf = 0;
    const loop = () => {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += ((v - 128) / 128) ** 2;
      setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4));
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      src.disconnect();
    };
  }, [stream, simulate]);

  const noisy = level > 0.75;
  return (
    <div aria-label="Microphone level" className="space-y-1">
      <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-[width] duration-100 ${noisy ? "bg-warning" : "bg-success"}`}
          style={{ width: `${Math.round(level * 100)}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {noisy ? "शोर ज़्यादा है (Noisy)" : "आवाज़ का स्तर (Mic level)"}
      </p>
    </div>
  );
}
