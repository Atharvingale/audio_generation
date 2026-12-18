import { useEffect, useMemo, useRef, useState } from "react";
import { Captions, ChevronLeft, ChevronRight, Loader2, Pause, Play } from "lucide-react";
import type { ScenePreset, ScriptBeat } from "../data/scriptPreset";
import { SPEAKER_LABELS } from "../data/scriptPreset";

interface AnimatedSceneStageProps {
  scene: ScenePreset;
  activeBeat: ScriptBeat | null;
  progress: number;
  isPlaying: boolean;
  isGenerating: boolean;
  hasAudio: boolean;
  canGoPrev: boolean;
  canGoNext: boolean;
  onTogglePlay: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export function AnimatedSceneStage({
  scene,
  activeBeat,
  progress,
  isPlaying,
  isGenerating,
  hasAudio,
  canGoPrev,
  canGoNext,
  onTogglePlay,
  onPrevScene,
  onNextScene,
}: AnimatedSceneStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);

  useEffect(() => {
    setImgFailed(false);
  }, [scene.id]);

  // Procedural atmospheric particle layer (snow, embers, dust, ash, CRT scanlines)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const count =
      scene.atmosphere === "snow" || scene.atmosphere === "window"
        ? 54
        : scene.atmosphere === "ash" || scene.atmosphere === "dust"
          ? 34
          : scene.atmosphere === "hearth"
            ? 24
            : 18;

    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx:
        scene.atmosphere === "snow" || scene.atmosphere === "window"
          ? -0.0004 - Math.random() * 0.0006
          : (Math.random() - 0.5) * 0.0003,
      vy:
        scene.atmosphere === "hearth"
          ? -0.0007 - Math.random() * 0.0009
          : scene.atmosphere === "snow" || scene.atmosphere === "window"
            ? 0.0009 + Math.random() * 0.0014
            : 0.0002 + Math.random() * 0.0004,
      size:
        scene.atmosphere === "snow" || scene.atmosphere === "window"
          ? 1.2 + Math.random() * 2.1
          : 1 + Math.random() * 1.8,
      alpha: 0.15 + Math.random() * 0.45,
    }));

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        if (
          canvas.width !== Math.floor(rect.width) ||
          canvas.height !== Math.floor(rect.height)
        ) {
          canvas.width = Math.floor(rect.width);
          canvas.height = Math.floor(rect.height);
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // CRT scanlines for shed monitor scenes
      if (scene.atmosphere === "crt" || scene.atmosphere === "static") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
        for (let y = (tick % 4) * 2; y < h; y += 6) {
          ctx.fillRect(0, y, w, 1);
        }
      }

      // Drifting particles
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.y > 1.05) {
          p.y = -0.05;
          p.x = Math.random();
        } else if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;

        const px = p.x * w;
        const py = p.y * h;

        if (scene.atmosphere === "hearth") {
          ctx.fillStyle = `rgba(245, 158, 11, ${p.alpha})`;
        } else if (scene.atmosphere === "ash") {
          ctx.fillStyle = `rgba(180, 185, 195, ${p.alpha * 0.7})`;
        } else if (scene.atmosphere === "dust") {
          ctx.fillStyle = `rgba(235, 225, 200, ${p.alpha * 0.45})`;
        } else {
          ctx.fillStyle = `rgba(235, 242, 250, ${p.alpha})`;
        }

        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [scene.id, scene.atmosphere]);

  // Extract a concise live subtitle line synced to current beat progress
  const activeSubtitle = useMemo(() => {
    if (!activeBeat || !isPlaying) return null;
    const lines = activeBeat.text
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return null;
    const idx = Math.min(
      lines.length - 1,
      Math.floor(((progress * 5) % 1) * lines.length)
    );
    return lines[idx] ?? lines[0];
  }, [activeBeat, isPlaying, progress]);

  const isZoomCue = activeBeat?.cueNote?.includes("ZOOM");
  const isFadeBlack =
    activeBeat?.cueNote?.includes("FADE TO BLACK") && progress > 0.92;

  return (
    <div className="relative h-80 sm:h-96 lg:h-full min-h-[340px] w-full overflow-hidden rounded-2xl border border-white/8 bg-[#050608]">
      {!imgFailed ? (
        <img
          key={scene.id}
          src={scene.heroImage}
          alt={scene.heroAlt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover ${
            isZoomCue ? "animate-ken-burns-zoom" : "animate-ken-burns"
          }`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F1115] to-[#161920] p-8 text-center">
          <span className="font-display text-2xl text-zinc-400">
            {scene.title}
          </span>
        </div>
      )}

      {/* Atmospheric Particle & Scanline Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Measured contrast scrim */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${
          isFadeBlack
            ? "bg-black/90"
            : "bg-gradient-to-t from-[#07080A]/95 via-[#07080A]/25 to-[#07080A]/30"
        }`}
      />

      {/* Top Stage Overlay: Scene cue + Captions toggle */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-2 text-xs font-mono-tabular text-zinc-300/90 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
          <span>{scene.sceneNumber}</span>
          <span aria-hidden="true">·</span>
          <span>{scene.timecode}</span>
          {activeBeat?.cueNote && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-400">{activeBeat.cueNote}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowCaptions((v) => !v)}
          aria-label={showCaptions ? "Hide captions" : "Show captions"}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium backdrop-blur-sm border transition-colors cursor-pointer ${
            showCaptions
              ? "bg-black/60 text-zinc-100 border-white/15"
              : "bg-black/40 text-zinc-400 border-white/10 hover:text-zinc-200"
          }`}
        >
          <Captions className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Captions</span>
        </button>
      </div>

      {/* Live Synced Subtitle Bar */}
      {showCaptions && activeSubtitle && (
        <div className="pointer-events-none absolute inset-x-6 bottom-20 flex justify-center">
          <div className="max-w-xl rounded-xl bg-black/75 backdrop-blur-md px-4 py-2.5 text-center border border-white/10">
            {activeBeat && activeBeat.speaker !== "Narrator" && (
              <div className="text-[11px] font-mono-tabular text-amber-400 mb-0.5">
                {SPEAKER_LABELS[activeBeat.speaker]}
              </div>
            )}
            <p
              className={`text-sm sm:text-base leading-snug ${
                activeBeat?.whisper
                  ? "font-display italic text-lg sm:text-xl text-amber-200"
                  : "text-zinc-100"
              }`}
            >
              {activeSubtitle}
            </p>
          </div>
        </div>
      )}

      {/* Bottom Transport & Scene Navigation Overlay */}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 p-5">
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-medium text-amber-400/90 truncate">
            {scene.sceneNumber} · {scene.title}
          </p>
          <p className="text-xs sm:text-sm text-zinc-200 truncate">
            {scene.heroCaption}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrevScene}
            disabled={!canGoPrev}
            aria-label="Previous scene"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-zinc-200 border border-white/15 hover:border-white/30 disabled:opacity-35 transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={isGenerating}
            aria-label={
              hasAudio && isPlaying
                ? "Pause narration"
                : "Play or synthesize scene"
            }
            className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-600/95 text-zinc-950 hover:bg-amber-500 transition-transform hover:scale-105 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            {isGenerating ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNextScene}
            disabled={!canGoNext}
            aria-label="Next scene"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-zinc-200 border border-white/15 hover:border-white/30 disabled:opacity-35 transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
