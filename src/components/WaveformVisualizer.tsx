import { useEffect, useRef } from "react";
import type { ScriptBeat } from "../data/scriptPreset";

interface WaveformVisualizerProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  progress: number; // 0..1
  duration: number;
  beats: ScriptBeat[];
  onSeek: (fraction: number) => void;
}

export function WaveformVisualizer({
  analyser,
  isPlaying,
  progress,
  duration,
  beats,
  onSeek,
}: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const freqData = analyser
      ? new Uint8Array(analyser.frequencyBinCount)
      : new Uint8Array(64);

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const targetW = Math.floor(rect.width * dpr);
        const targetH = Math.floor(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(freqData);
      }

      const barCount = 72;
      const gap = Math.max(2 * dpr, w * 0.004);
      const barWidth = Math.max(2 * dpr, (w - gap * (barCount - 1)) / barCount);
      const centerY = h / 2;

      for (let i = 0; i < barCount; i++) {
        const normX = i / (barCount - 1);
        const isPlayed = normX <= progress;

        // Deterministic organic envelope + live FFT reactivity
        const baseEnvelope =
          0.22 +
          0.32 * Math.sin(normX * Math.PI * 3.2 + 0.7) * Math.sin(normX * Math.PI) +
          0.16 * Math.cos(normX * Math.PI * 7.5);

        let amp = Math.max(0.12, Math.abs(baseEnvelope));
        if (analyser && isPlaying) {
          const binIndex = Math.min(
            freqData.length - 1,
            Math.floor((i / barCount) * (freqData.length * 0.65))
          );
          const liveLevel = freqData[binIndex] / 255;
          amp = Math.max(0.12, baseEnvelope * 0.45 + liveLevel * 0.75);
        }

        const barH = Math.min(h * 0.86, Math.max(4 * dpr, amp * h * 0.82));
        const x = i * (barWidth + gap);
        const y = centerY - barH / 2;

        ctx.fillStyle = isPlayed
          ? "rgba(245, 158, 11, 0.92)"
          : "rgba(241, 240, 236, 0.16)";

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, barWidth / 2);
        ctx.fill();
      }

      // Playhead line
      if (duration > 0) {
        const headX = Math.max(0, Math.min(w - 2 * dpr, progress * w));
        ctx.fillStyle = "#F59E0B";
        ctx.fillRect(headX, 0, 2 * dpr, h);
      }

      if (isPlaying) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [analyser, isPlaying, progress, duration]);

  // Calculate cumulative beat marker positions
  const totalWeight = beats.reduce((acc, b) => acc + b.weight, 0) || 1;
  let running = 0;
  const markers = beats.map((beat) => {
    const startFrac = running / totalWeight;
    running += beat.weight;
    return { id: beat.id, label: beat.indexLabel, title: beat.title, startFrac };
  });

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(frac);
  };

  return (
    <div className="space-y-2">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Narration timeline"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(progress * duration)}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") onSeek(Math.min(1, progress + 0.05));
          if (e.key === "ArrowLeft") onSeek(Math.max(0, progress - 0.05));
        }}
        className="relative h-16 w-full cursor-pointer rounded-lg bg-[#090B0E] px-2 py-2 border border-white/8 focus-visible:outline-2 focus-visible:outline-amber-500"
      >
        <canvas ref={canvasRef} className="h-full w-full block" />
      </div>

      <div className="relative h-5 w-full">
        {markers.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onSeek(m.startFrac)}
            style={{ left: `${m.startFrac * 100}%` }}
            className="absolute top-0 text-[11px] font-mono-tabular text-zinc-400 hover:text-amber-400 transition-colors whitespace-nowrap focus-visible:outline-1 focus-visible:outline-amber-500"
            title={`Jump to ${m.label} · ${m.title}`}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}
