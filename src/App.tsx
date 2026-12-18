import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Flame,
  Layers,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  Wind,
} from "lucide-react";
import {
  DEFAULT_CAST_VOICES,
  DEFAULT_SCENE_ID,
  DEFAULT_VOICE_DIRECTION,
  SCENES,
  SPEAKER_LABELS,
  STORY_META,
  VOICE_OPTIONS,
  type PacingMode,
  type ScriptBeat,
  type SpeakerRole,
  type VoiceId,
} from "./data/scriptPreset";
import { AnimatedSceneStage } from "./components/AnimatedSceneStage";
import {
  StoryboardRail,
  type SceneSyncStatus,
} from "./components/StoryboardRail";
import { WaveformVisualizer } from "./components/WaveformVisualizer";
import { CabinAmbienceEngine } from "./utils/ambientAudio";

interface SceneAudioTake {
  url: string;
  label: string;
  duration: number;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function base64ToWavUrl(base64: string, mimeType: string): string {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || "audio/wav" });
  return URL.createObjectURL(blob);
}

const CAST_ROLES: { role: SpeakerRole; hint: string }[] = [
  { role: "Narrator", hint: "Campfire storyteller & suspense lead" },
  { role: "OldMan", hint: "Weathered elder & upstairs whisper" },
  { role: "Radio", hint: "Shortwave emergency responder (Scene 4)" },
  { role: "Protagonist", hint: "Younger self & spoken cabin reactions" },
];

export default function App() {
  // Active scene & per-scene script beats (starts on Scene 1)
  const [activeSceneId, setActiveSceneId] = useState<string>(DEFAULT_SCENE_ID);
  const [sceneBeatsMap, setSceneBeatsMap] = useState<
    Record<string, ScriptBeat[]>
  >(() =>
    Object.fromEntries(SCENES.map((scene) => [scene.id, scene.beats]))
  );

  // Cast & Voice configuration
  const [castMode, setCastMode] = useState<"multi" | "single">("multi");
  const [castVoices, setCastVoices] =
    useState<Record<SpeakerRole, VoiceId>>(DEFAULT_CAST_VOICES);
  const [voiceDirection, setVoiceDirection] = useState<string>(
    DEFAULT_VOICE_DIRECTION
  );
  const [pacing, setPacing] = useState<PacingMode>("slow");
  const [includeBreaths, setIncludeBreaths] = useState<boolean>(true);
  const [scriptViewMode, setScriptViewMode] = useState<"teleprompter" | "edit">(
    "teleprompter"
  );

  // Continuous playback & batch synthesis state
  const [continuousPlay, setContinuousPlay] = useState<boolean>(true);
  const [isBatchRunning, setIsBatchRunning] = useState<boolean>(false);
  const batchCancelRef = useRef<boolean>(false);

  // Audio generation & playback state (kept per scene)
  const [sceneStatusMap, setSceneStatusMap] = useState<
    Record<string, SceneSyncStatus>
  >({});
  const [auditioningBeatId, setAuditioningBeatId] = useState<string | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sceneAudioMap, setSceneAudioMap] = useState<
    Record<string, SceneAudioTake>
  >({});
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [masterVolume, setMasterVolume] = useState<number>(0.92);

  // Prop image resilience
  const [failedPropIds, setFailedPropIds] = useState<Record<string, boolean>>(
    {}
  );

  // Ambient soundscape mixer state
  const [ambienceEnabled, setAmbienceEnabled] = useState<boolean>(false);
  const [fireLevel, setFireLevel] = useState<number>(0.45);
  const [windLevel, setWindLevel] = useState<number>(0.3);

  // Audio & Web Audio refs
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceConnectedRef = useRef<boolean>(false);
  const ambienceRef = useRef<CabinAmbienceEngine | null>(null);
  const sceneAudioUrlsRef = useRef<Record<string, string>>({});
  const autoPlayOnSwitchRef = useRef<boolean>(false);

  // Refs for fresh state during async batch & auto-advance callbacks
  const activeSceneIdRef = useRef(activeSceneId);
  activeSceneIdRef.current = activeSceneId;
  const sceneAudioMapRef = useRef(sceneAudioMap);
  sceneAudioMapRef.current = sceneAudioMap;
  const continuousPlayRef = useRef(continuousPlay);
  continuousPlayRef.current = continuousPlay;

  const activeSceneIndex = useMemo(
    () => Math.max(0, SCENES.findIndex((s) => s.id === activeSceneId)),
    [activeSceneId]
  );
  const activeScene = SCENES[activeSceneIndex] ?? SCENES[0];
  const beats = sceneBeatsMap[activeScene.id] ?? activeScene.beats;
  const activeTake = sceneAudioMap[activeScene.id] ?? null;
  const audioUrl = activeTake?.url ?? null;
  const audioSourceLabel =
    activeTake?.label ?? `Full ${activeScene.sceneNumber} Take`;
  const isCurrentSceneGenerating =
    sceneStatusMap[activeScene.id] === "generating";

  // Cleanup object URLs and ambience on unmount
  useEffect(() => {
    return () => {
      batchCancelRef.current = true;
      Object.values(sceneAudioUrlsRef.current).forEach((url) => {
        URL.revokeObjectURL(url);
      });
      ambienceRef.current?.stop();
    };
  }, []);

  // Sync ambience engine with controls
  useEffect(() => {
    if (!ambienceRef.current) {
      ambienceRef.current = new CabinAmbienceEngine();
    }
    if (ambienceEnabled) {
      ambienceRef.current.start(fireLevel, windLevel);
    } else {
      ambienceRef.current.stop();
    }
  }, [ambienceEnabled, fireLevel, windLevel]);

  // Sync playback rate and volume
  useEffect(() => {
    const el = audioElRef.current;
    if (!el) return;
    el.playbackRate = playbackRate;
    el.volume = masterVolume;
  }, [playbackRate, masterVolume]);

  const ensureWebAudioAnalyser = useCallback(() => {
    const el = audioElRef.current;
    if (!el) return;
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume();
    }
    if (!sourceConnectedRef.current) {
      const ctx = audioCtxRef.current;
      const source = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      analyserRef.current = analyser;
      sourceConnectedRef.current = true;
    }
  }, []);

  // Load scene's saved audio when switching scenes
  useEffect(() => {
    const el = audioElRef.current;
    if (!el) return;
    el.pause();
    setIsPlaying(false);
    setCurrentTime(0);
    setErrorMessage(null);

    const saved = sceneAudioMapRef.current[activeSceneId];
    if (saved?.url) {
      el.src = saved.url;
      el.load();
      setDuration(saved.duration || 0);
      if (autoPlayOnSwitchRef.current) {
        autoPlayOnSwitchRef.current = false;
        ensureWebAudioAnalyser();
        void el
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    } else {
      autoPlayOnSwitchRef.current = false;
      el.removeAttribute("src");
      el.load();
      setDuration(0);
    }
  }, [activeSceneId, ensureWebAudioAnalyser]);

  const synthesizeBeats = useCallback(
    async (
      sceneId: string,
      targetBeats: ScriptBeat[],
      label: string,
      options?: { singleBeatId?: string; autoPlay?: boolean }
    ): Promise<boolean> => {
      setErrorMessage(null);
      if (options?.singleBeatId) {
        setAuditioningBeatId(options.singleBeatId);
      } else {
        setSceneStatusMap((prev) => ({ ...prev, [sceneId]: "generating" }));
      }

      try {
        const response = await fetch("/api/narrate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            voice: castVoices.Narrator,
            castMode,
            castVoices,
            voiceDirection,
            pacing,
            includeBreaths,
            beats: targetBeats,
          }),
        });

        const data = (await response.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };

        if (!response.ok || !data.audioBase64) {
          throw new Error(
            data.error || "Unable to synthesize narration audio."
          );
        }

        const nextUrl = base64ToWavUrl(
          data.audioBase64,
          data.mimeType || "audio/wav"
        );
        const prevUrl = sceneAudioUrlsRef.current[sceneId];
        if (prevUrl) {
          URL.revokeObjectURL(prevUrl);
        }
        sceneAudioUrlsRef.current[sceneId] = nextUrl;

        setSceneAudioMap((prev) => ({
          ...prev,
          [sceneId]: { url: nextUrl, label, duration: 0 },
        }));

        if (!options?.singleBeatId) {
          setSceneStatusMap((prev) => ({ ...prev, [sceneId]: "ready" }));
        }

        if (sceneId === activeSceneIdRef.current) {
          setCurrentTime(0);
          setIsPlaying(false);
          const el = audioElRef.current;
          if (el) {
            el.src = nextUrl;
            el.load();
            if (options?.autoPlay !== false) {
              ensureWebAudioAnalyser();
              try {
                await el.play();
                setIsPlaying(true);
              } catch {
                // Autoplay may be deferred if not triggered directly
              }
            }
          }
        }
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "An unexpected error occurred during synthesis.";
        setErrorMessage(message);
        if (!options?.singleBeatId) {
          setSceneStatusMap((prev) => ({ ...prev, [sceneId]: "error" }));
        }
        return false;
      } finally {
        setAuditioningBeatId(null);
      }
    },
    [
      castMode,
      castVoices,
      voiceDirection,
      pacing,
      includeBreaths,
      ensureWebAudioAnalyser,
    ]
  );

  const handleGenerateActiveScene = () => {
    void synthesizeBeats(
      activeScene.id,
      beats,
      `Full ${activeScene.sceneNumber} Take`,
      { autoPlay: true }
    );
  };

  const handleSynthesizeAllScenes = async () => {
    if (isBatchRunning) {
      batchCancelRef.current = true;
      return;
    }

    batchCancelRef.current = false;
    setIsBatchRunning(true);
    setErrorMessage(null);

    const pendingScenes = SCENES.filter(
      (s) => !sceneAudioMapRef.current[s.id]?.url
    );
    if (pendingScenes.length === 0) {
      setIsBatchRunning(false);
      return;
    }

    setSceneStatusMap((prev) => {
      const next = { ...prev };
      for (const s of pendingScenes) {
        next[s.id] = "queued";
      }
      return next;
    });

    for (const scene of pendingScenes) {
      if (batchCancelRef.current) {
        setSceneStatusMap((prev) => {
          const next = { ...prev };
          for (const s of pendingScenes) {
            if (next[s.id] === "queued") next[s.id] = "idle";
          }
          return next;
        });
        break;
      }
      const targetBeats = sceneBeatsMap[scene.id] ?? scene.beats;
      const ok = await synthesizeBeats(
        scene.id,
        targetBeats,
        `Full ${scene.sceneNumber} Take`,
        { autoPlay: scene.id === activeSceneIdRef.current }
      );
      if (!ok && batchCancelRef.current) break;
    }

    setIsBatchRunning(false);
  };

  const handleAuditionBeat = (beat: ScriptBeat) => {
    void synthesizeBeats(
      activeScene.id,
      [beat],
      `${activeScene.sceneNumber} · Beat ${beat.indexLabel} (${beat.title})`,
      { singleBeatId: beat.id, autoPlay: true }
    );
  };

  const togglePlayPause = async () => {
    const el = audioElRef.current;
    if (!el || !audioUrl) {
      handleGenerateActiveScene();
      return;
    }
    ensureWebAudioAnalyser();
    if (el.paused) {
      await el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleRestart = async () => {
    const el = audioElRef.current;
    if (!el || !audioUrl) return;
    ensureWebAudioAnalyser();
    el.currentTime = 0;
    setCurrentTime(0);
    await el.play();
    setIsPlaying(true);
  };

  const handleSeek = (fraction: number) => {
    const el = audioElRef.current;
    if (!el || !duration) return;
    const target = Math.max(0, Math.min(duration, fraction * duration));
    el.currentTime = target;
    setCurrentTime(target);
  };

  const handleDownloadWav = () => {
    if (!audioUrl) return;
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = activeScene.downloadFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleResetScene = () => {
    setCastVoices(DEFAULT_CAST_VOICES);
    setVoiceDirection(DEFAULT_VOICE_DIRECTION);
    setPacing("slow");
    setIncludeBreaths(true);
    setSceneBeatsMap((prev) => ({
      ...prev,
      [activeScene.id]: activeScene.beats,
    }));
    setErrorMessage(null);
  };

  const updateBeat = (beatId: string, patch: Partial<ScriptBeat>) => {
    setSceneBeatsMap((prev) => ({
      ...prev,
      [activeScene.id]: (prev[activeScene.id] ?? activeScene.beats).map((b) =>
        b.id === beatId ? { ...b, ...patch } : b
      ),
    }));
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    if (!continuousPlayRef.current) return;
    if (audioSourceLabel !== `Full ${activeScene.sceneNumber} Take`) return;

    const nextScene = SCENES[activeSceneIndex + 1];
    if (!nextScene) return;

    if (sceneAudioMapRef.current[nextScene.id]?.url) {
      autoPlayOnSwitchRef.current = true;
      setActiveSceneId(nextScene.id);
    } else {
      setActiveSceneId(nextScene.id);
    }
  };

  // Compute active beat during full-scene playback based on proportional beat weights
  const progress = duration > 0 ? currentTime / duration : 0;
  const fullTakeLabel = `Full ${activeScene.sceneNumber} Take`;
  const activeBeat = useMemo(() => {
    if (!audioUrl || audioSourceLabel !== fullTakeLabel) return null;
    if (duration <= 0) return null;
    const totalWeight = beats.reduce((acc, b) => acc + b.weight, 0) || 1;
    let cursor = 0;
    for (const beat of beats) {
      const end = cursor + beat.weight / totalWeight;
      if (progress <= end + 0.001) return beat;
      cursor = end;
    }
    return beats[beats.length - 1] ?? null;
  }, [audioUrl, audioSourceLabel, fullTakeLabel, beats, duration, progress]);

  const totalWordCount = useMemo(() => {
    return beats
      .map((b) => b.text.trim().split(/\s+/).filter(Boolean).length)
      .reduce((sum, n) => sum + n, 0);
  }, [beats]);

  const readySceneCount = useMemo(
    () => SCENES.filter((s) => Boolean(sceneAudioMap[s.id]?.url)).length,
    [sceneAudioMap]
  );

  const propImgFailed = Boolean(failedPropIds[activeScene.id]);

  return (
    <div className="min-h-screen bg-[#07080A] text-[#F1F0EC]">
      {/* Hidden native audio element wired to Web Audio Analyser */}
      <audio
        ref={audioElRef}
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          setDuration(d);
          setSceneAudioMap((prev) => {
            const cur = prev[activeScene.id];
            if (!cur) return prev;
            return { ...prev, [activeScene.id]: { ...cur, duration: d } };
          });
        }}
        onEnded={handleAudioEnded}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Top Bar Contract: 3 zones, 1 row, gap-8 */}
      <header className="border-b border-white/8 bg-[#07080A]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-2xl font-semibold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500"
          >
            Nocturne
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
          >
            <a
              href="#storyboard"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Storyboard
            </a>
            <a
              href="#player"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Player
            </a>
            <a
              href="#storyline"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Script
            </a>
            <a
              href="#voice-studio"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Cast & Voice
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleGenerateActiveScene}
              disabled={isCurrentSceneGenerating}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {isCurrentSceneGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Synthesizing</span>
                </>
              ) : (
                <span>Generate {activeScene.sceneNumber}</span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1200px] px-6 pb-20 pt-8 space-y-10">
        {/* Episode Title & 9-Scene Storyboard Filmstrip */}
        <section id="storyboard" className="space-y-5 border-b border-white/8 pb-7">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span>{STORY_META.subtitle}</span>
                <span aria-hidden="true">·</span>
                <span>{STORY_META.genre}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {STORY_META.totalRuntime}
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-50 [text-wrap:balance]">
                {STORY_META.seriesTitle}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={continuousPlay}
                onClick={() => setContinuousPlay((v) => !v)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  continuousPlay
                    ? "bg-amber-600/20 text-amber-300 border border-amber-500/40"
                    : "bg-[#0F1115] text-zinc-400 border border-white/10 hover:text-zinc-200"
                }`}
              >
                Continuous Story: {continuousPlay ? "On" : "Off"}
              </button>

              <button
                type="button"
                onClick={handleSynthesizeAllScenes}
                disabled={readySceneCount === SCENES.length && !isBatchRunning}
                className="inline-flex items-center gap-2 rounded-lg border border-white/14 bg-[#0F1115] px-4 py-2 text-xs font-semibold text-zinc-100 hover:border-amber-500/60 hover:text-amber-200 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isBatchRunning ? (
                  <>
                    <Square className="h-3.5 w-3.5 text-amber-400" />
                    <span>Stop Batch ({readySceneCount}/9 Ready)</span>
                  </>
                ) : readySceneCount === SCENES.length ? (
                  <>
                    <Layers className="h-3.5 w-3.5 text-amber-400" />
                    <span>All 9 Scenes Ready</span>
                  </>
                ) : (
                  <>
                    <Layers className="h-3.5 w-3.5 text-amber-400" />
                    <span>Synthesize All 9 Scenes</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <StoryboardRail
            scenes={SCENES}
            activeSceneId={activeScene.id}
            sceneStatusMap={sceneStatusMap}
            onSelectScene={setActiveSceneId}
          />
        </section>

        {/* Active Scene Hero Split & Animated Stage */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-1 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <span>{activeScene.sceneNumber} of 9</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{activeScene.timecode}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {castMode === "multi"
                    ? "Multi-Voice Cast"
                    : "Single Narrator"}
                </span>
              </div>

              <h2 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.06] tracking-tight text-zinc-50 [text-wrap:balance]">
                {activeScene.title}
              </h2>

              <p className="text-base leading-relaxed text-zinc-300">
                {activeScene.synopsis}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={audioUrl ? togglePlayPause : handleGenerateActiveScene}
                disabled={isCurrentSceneGenerating}
                className="inline-flex items-center gap-2.5 rounded-lg bg-amber-600 px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-amber-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {isCurrentSceneGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Synthesizing {activeScene.sceneNumber}...</span>
                  </>
                ) : audioUrl && isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Pause {activeScene.sceneNumber}</span>
                  </>
                ) : audioUrl ? (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Play {activeScene.sceneNumber}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Generate {activeScene.sceneNumber} Audio</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetScene}
                className="inline-flex items-center gap-2 rounded-lg border border-white/12 px-4 py-3 text-sm font-medium text-zinc-300 hover:text-white hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Scene</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <AnimatedSceneStage
              scene={activeScene}
              activeBeat={activeBeat}
              progress={progress}
              isPlaying={isPlaying}
              isGenerating={isCurrentSceneGenerating}
              hasAudio={Boolean(audioUrl)}
              canGoPrev={activeSceneIndex > 0}
              canGoNext={activeSceneIndex < SCENES.length - 1}
              onTogglePlay={togglePlayPause}
              onPrevScene={() => {
                const prev = SCENES[activeSceneIndex - 1];
                if (prev) setActiveSceneId(prev.id);
              }}
              onNextScene={() => {
                const next = SCENES[activeSceneIndex + 1];
                if (next) setActiveSceneId(next.id);
              }}
            />
          </div>
        </section>

        {/* Full-Width Acoustic & Story Spec Strip */}
        <section
          aria-label="Scene specifications"
          className="grid grid-cols-2 md:grid-cols-4 border-y border-white/8 divide-y md:divide-y-0 md:divide-x divide-white/8"
        >
          <div className="py-4 pr-6">
            <div className="text-xs text-zinc-400">Scene Timecode</div>
            <div className="mt-1 font-mono-tabular text-lg font-medium text-zinc-100">
              {duration > 0 ? formatTime(duration) : activeScene.timecode}
            </div>
          </div>
          <div className="py-4 md:px-6">
            <div className="text-xs text-zinc-400">Scenes Synthesized</div>
            <div className="mt-1 font-mono-tabular text-lg font-medium text-zinc-100">
              {readySceneCount} / {SCENES.length} Ready
            </div>
          </div>
          <div className="py-4 md:px-6">
            <div className="text-xs text-zinc-400">Active Cast</div>
            <div className="mt-1 text-lg font-medium text-zinc-100">
              {castMode === "multi"
                ? `Multi-Voice · ${castVoices.Narrator}`
                : `Solo · ${castVoices.Narrator}`}
            </div>
          </div>
          <div className="py-4 md:pl-6">
            <div className="text-xs text-zinc-400">Scene Length</div>
            <div className="mt-1 font-mono-tabular text-lg font-medium text-zinc-100">
              {beats.length} Beats · {totalWordCount} Words
            </div>
          </div>
        </section>

        {/* Master Audio Player & Ambient Mixer */}
        <section
          id="player"
          className="rounded-2xl border border-white/8 bg-[#0F1115] p-6 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-zinc-100">
                Narration Deck
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {audioUrl
                  ? `Loaded: ${audioSourceLabel}`
                  : `Press Generate ${activeScene.sceneNumber} to synthesize the 24 kHz WAV performance.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-lg bg-[#07080A] p-1 border border-white/8">
                {[0.85, 1.0, 1.15].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className={`px-2.5 py-1 text-xs font-mono-tabular rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      playbackRate === rate
                        ? "bg-amber-600 text-zinc-950 font-semibold"
                        : "text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    {rate.toFixed(2).replace(/\.00$/, ".0")}x
                  </button>
                ))}
              </div>

              {audioUrl && (
                <button
                  type="button"
                  onClick={handleDownloadWav}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#07080A] px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-white/25 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download WAV</span>
                </button>
              )}
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-sm text-red-200"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={handleGenerateActiveScene}
                className="text-xs font-semibold text-red-100 underline underline-offset-4 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry Synthesis
              </button>
            </div>
          )}

          <WaveformVisualizer
            analyser={analyserRef.current}
            isPlaying={isPlaying}
            progress={progress}
            duration={duration}
            beats={beats}
            onSeek={handleSeek}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlayPause}
                disabled={isCurrentSceneGenerating}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isCurrentSceneGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Synthesizing</span>
                  </>
                ) : isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>{audioUrl ? "Play" : "Synthesize & Play"}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                disabled={!audioUrl}
                aria-label="Restart playback from beginning"
                className="inline-flex items-center justify-center rounded-lg border border-white/10 p-2.5 text-zinc-300 hover:text-white hover:border-white/25 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <span className="font-mono-tabular text-sm text-zinc-300 ml-1">
                {formatTime(currentTime)}{" "}
                <span className="text-zinc-500">/</span>{" "}
                {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-56">
              <Volume2 className="h-4 w-4 text-zinc-400 shrink-0" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={masterVolume}
                onChange={(e) => setMasterVolume(Number(e.target.value))}
                aria-label="Narration volume"
                className="studio-slider w-full"
              />
              <span className="font-mono-tabular text-xs text-zinc-400 w-9 text-right">
                {Math.round(masterVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Ambient Soundscape Layer */}
          <div
            id="ambience"
            className="border-t border-white/8 pt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
          >
            <div className="md:col-span-4 flex items-center justify-between md:justify-start gap-4">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">
                  Cabin Atmosphere Layer
                </h3>
                <p className="text-xs text-zinc-400">
                  Live synthesized hearth crackle & mountain wind
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAmbienceEnabled((v) => !v)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  ambienceEnabled
                    ? "bg-amber-600/20 text-amber-300 border border-amber-500/40"
                    : "bg-[#07080A] text-zinc-400 border border-white/10 hover:text-zinc-200"
                }`}
              >
                {ambienceEnabled ? "Ambience On" : "Enable Ambience"}
              </button>
            </div>

            <div className="md:col-span-4 flex items-center gap-3">
              <Flame className="h-4 w-4 text-amber-500/80 shrink-0" />
              <span className="text-xs text-zinc-300 whitespace-nowrap shrink-0">
                Fireplace
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={fireLevel}
                onChange={(e) => {
                  setFireLevel(Number(e.target.value));
                  if (!ambienceEnabled) setAmbienceEnabled(true);
                }}
                aria-label="Fireplace volume"
                className="studio-slider w-full"
              />
              <span className="font-mono-tabular text-xs text-zinc-400 w-9 text-right">
                {Math.round(fireLevel * 100)}%
              </span>
            </div>

            <div className="md:col-span-4 flex items-center gap-3">
              <Wind className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-xs text-zinc-300 whitespace-nowrap shrink-0">
                Winter Wind
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={windLevel}
                onChange={(e) => {
                  setWindLevel(Number(e.target.value));
                  if (!ambienceEnabled) setAmbienceEnabled(true);
                }}
                aria-label="Winter wind volume"
                className="studio-slider w-full"
              />
              <span className="font-mono-tabular text-xs text-zinc-400 w-9 text-right">
                {Math.round(windLevel * 100)}%
              </span>
            </div>
          </div>
        </section>

        {/* Main 2-Column Editorial Workspace */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Storyline Script & Teleprompter */}
          <div id="storyline" className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4">
              <div>
                <h2 className="font-display text-3xl font-semibold text-zinc-100">
                  {activeScene.sceneNumber} Script
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  {scriptViewMode === "teleprompter"
                    ? "Live beat tracking synced to playback timeline"
                    : "Edit lines, speaker roles, pauses, and per-beat direction"}
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-[#0F1115] p-1 border border-white/8">
                <button
                  type="button"
                  onClick={() => setScriptViewMode("teleprompter")}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    scriptViewMode === "teleprompter"
                      ? "bg-amber-600 text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  Teleprompter
                </button>
                <button
                  type="button"
                  onClick={() => setScriptViewMode("edit")}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    scriptViewMode === "edit"
                      ? "bg-amber-600 text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  Edit Beats
                </button>
              </div>
            </div>

            {scriptViewMode === "teleprompter" ? (
              <div className="divide-y divide-white/8">
                {beats.map((beat) => {
                  const isActive = activeBeat?.id === beat.id;
                  const isAuditioning = auditioningBeatId === beat.id;
                  const paragraphs = beat.text
                    .split(/\n\s*\n/)
                    .map((p) => p.trim())
                    .filter(Boolean);

                  return (
                    <article
                      key={beat.id}
                      className={`py-7 transition-colors ${
                        isActive ? "bg-amber-500/[0.04] -mx-4 px-4 rounded-xl" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                          <span
                            className={`font-mono-tabular font-medium ${
                              isActive ? "text-amber-400" : "text-zinc-300"
                            }`}
                          >
                            {beat.indexLabel}. {beat.title}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              beat.speaker !== "Narrator"
                                ? "text-amber-300/90 font-medium"
                                : ""
                            }
                          >
                            {castMode === "single"
                              ? "Narrator"
                              : SPEAKER_LABELS[beat.speaker]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {beat.whisper
                              ? "Whispered Delivery"
                              : beat.pauseAfter
                                ? "Dramatic Pause"
                                : "Continuous"}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAuditionBeat(beat)}
                          disabled={isCurrentSceneGenerating || isAuditioning}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          {isAuditioning ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin" />
                              <span>Synthesizing</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3" />
                              <span>Audition Beat</span>
                            </>
                          )}
                        </button>
                      </div>

                      {beat.cueNote && (
                        <div className="my-4 py-2.5 px-4 rounded-lg bg-[#0F1115] border border-white/8 text-xs font-mono-tabular text-amber-400/90">
                          [{beat.cueNote}]
                        </div>
                      )}

                      <div className="space-y-4">
                        {paragraphs.map((para, idx) => {
                          const isDramaticQuote =
                            (beat.whisper || beat.speaker !== "Narrator") &&
                            para.startsWith('"') &&
                            para.endsWith('"');
                          const isBeatEmphasis =
                            para === "Tick." ||
                            para === "The footsteps stop." ||
                            para === "Is you." ||
                            para === "Gone." ||
                            para === "11:47.";

                          return (
                            <p
                              key={idx}
                              className={
                                isDramaticQuote
                                  ? "font-display italic text-2xl sm:text-3xl text-amber-200 tracking-wide pt-1"
                                  : isBeatEmphasis
                                    ? "font-display text-xl sm:text-2xl text-zinc-100 tracking-wide"
                                    : `text-[15px] sm:text-base leading-[1.75] ${
                                        isActive
                                          ? "text-zinc-50"
                                          : "text-zinc-200/90"
                                      }`
                              }
                            >
                              {para}
                            </p>
                          );
                        })}
                      </div>

                      <p className="mt-4 text-xs text-zinc-500">
                        Direction: {beat.style}
                      </p>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-6">
                {beats.map((beat) => {
                  const isAuditioning = auditioningBeatId === beat.id;
                  return (
                    <div
                      key={beat.id}
                      className="rounded-xl border border-white/8 bg-[#0F1115] p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-zinc-100">
                          {beat.indexLabel}. {beat.title}
                        </span>

                        <div className="flex items-center gap-3">
                          <select
                            aria-label={`Speaker for ${beat.title}`}
                            value={beat.speaker}
                            onChange={(e) =>
                              updateBeat(beat.id, {
                                speaker: e.target.value as SpeakerRole,
                              })
                            }
                            className="rounded-lg border border-white/12 bg-[#07080A] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                          >
                            {CAST_ROLES.map((r) => (
                              <option key={r.role} value={r.role}>
                                {SPEAKER_LABELS[r.role]}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => handleAuditionBeat(beat)}
                            disabled={isCurrentSceneGenerating || isAuditioning}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-amber-500/50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            {isAuditioning ? (
                              <>
                                <Loader2 className="h-3 w-3 animate-spin" />
                                <span>Synthesizing</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3" />
                                <span>Audition Beat</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor={`text-${beat.id}`}
                          className="block text-xs font-medium text-zinc-400"
                        >
                          Spoken Script
                        </label>
                        <textarea
                          id={`text-${beat.id}`}
                          rows={4}
                          value={beat.text}
                          onChange={(e) =>
                            updateBeat(beat.id, { text: e.target.value })
                          }
                          className="w-full rounded-lg border border-white/10 bg-[#07080A] px-3.5 py-2.5 text-sm leading-relaxed text-zinc-100 focus:border-amber-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor={`style-${beat.id}`}
                          className="block text-xs font-medium text-zinc-400"
                        >
                          Beat Vocal Direction
                        </label>
                        <input
                          id={`style-${beat.id}`}
                          type="text"
                          value={beat.style}
                          onChange={(e) =>
                            updateBeat(beat.id, { style: e.target.value })
                          }
                          className="w-full rounded-lg border border-white/10 bg-[#07080A] px-3.5 py-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-6 pt-1">
                        <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={beat.pauseAfter}
                            onChange={(e) =>
                              updateBeat(beat.id, {
                                pauseAfter: e.target.checked,
                              })
                            }
                            className="accent-amber-500 h-4 w-4 rounded"
                          />
                          <span>Hold Dramatic Pause After Beat</span>
                        </label>

                        <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={beat.whisper}
                            onChange={(e) =>
                              updateBeat(beat.id, { whisper: e.target.checked })
                            }
                            className="accent-amber-500 h-4 w-4 rounded"
                          />
                          <span>Whispered Delivery</span>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Multi-Voice Cast & Pacing Studio */}
          <aside id="voice-studio" className="lg:col-span-5 space-y-8">
            <div className="rounded-2xl border border-white/8 bg-[#0F1115] p-6 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-zinc-100">
                    Cast & Voice Studio
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Assign distinct character timbres or unify under one solo narrator.
                  </p>
                </div>
              </div>

              {/* Cast Mode Segmented Control */}
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#07080A] p-1 border border-white/8">
                <button
                  type="button"
                  onClick={() => setCastMode("multi")}
                  className={`px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                    castMode === "multi"
                      ? "bg-amber-600 text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  Multi-Voice Cast
                </button>
                <button
                  type="button"
                  onClick={() => setCastMode("single")}
                  className={`px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                    castMode === "single"
                      ? "bg-amber-600 text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  Single Narrator
                </button>
              </div>

              {/* Cast Assignments */}
              {castMode === "multi" ? (
                <div className="space-y-3">
                  {CAST_ROLES.map(({ role, hint }) => (
                    <div
                      key={role}
                      className="flex items-center justify-between gap-4 rounded-xl border border-white/8 bg-[#07080A] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-zinc-100">
                          {SPEAKER_LABELS[role]}
                        </div>
                        <div className="text-xs text-zinc-400 truncate">
                          {hint}
                        </div>
                      </div>

                      <select
                        aria-label={`Voice for ${SPEAKER_LABELS[role]}`}
                        value={castVoices[role]}
                        onChange={(e) =>
                          setCastVoices((prev) => ({
                            ...prev,
                            [role]: e.target.value as VoiceId,
                          }))
                        }
                        className="rounded-lg border border-white/12 bg-[#0F1115] px-3 py-1.5 text-xs font-medium text-amber-300 focus:border-amber-500 focus:outline-none shrink-0"
                      >
                        {VOICE_OPTIONS.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} ({v.character})
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <span className="block text-xs font-medium text-zinc-300">
                    Solo Narrator Voice
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {VOICE_OPTIONS.slice(0, 3).map((option) => {
                      const selected = castVoices.Narrator === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() =>
                            setCastVoices((prev) => ({
                              ...prev,
                              Narrator: option.id,
                            }))
                          }
                          className={`text-left rounded-xl border px-4 py-3 transition-colors cursor-pointer ${
                            selected
                              ? "border-amber-500/70 bg-amber-500/[0.08]"
                              : "border-white/8 bg-[#07080A] hover:border-white/20"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-zinc-100">
                              {option.name}
                            </span>
                            <span
                              className={`text-xs ${
                                selected ? "text-amber-400" : "text-zinc-400"
                              }`}
                            >
                              {option.character}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                            {option.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pacing Segmented Control */}
              <div className="space-y-2.5">
                <span className="block text-xs font-medium text-zinc-300">
                  Cadence & Pause Profile
                </span>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#07080A] p-1 border border-white/8">
                  {(
                    [
                      { id: "slow", label: "Slow Campfire" },
                      { id: "measured", label: "Measured" },
                      { id: "tight", label: "Tighter Cut" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPacing(item.id)}
                      className={`px-2 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                        pacing === item.id
                          ? "bg-amber-600 text-zinc-950 font-semibold"
                          : "text-zinc-400 hover:text-zinc-100"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Natural Breathing Toggle */}
              <div className="flex items-center justify-between gap-4 py-2 border-y border-white/8">
                <div>
                  <div className="text-xs font-medium text-zinc-200">
                    Natural Breathing Cues
                  </div>
                  <div className="text-xs text-zinc-400">
                    Inserts subtle inhales between dramatic shifts
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeBreaths}
                  onClick={() => setIncludeBreaths((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    includeBreaths
                      ? "bg-amber-600/20 text-amber-300 border border-amber-500/40"
                      : "bg-[#07080A] text-zinc-400 border border-white/10"
                  }`}
                >
                  {includeBreaths ? "Enabled" : "Off"}
                </button>
              </div>

              {/* Master Voice Direction Prompt */}
              <div className="space-y-2">
                <label
                  htmlFor="master-voice-direction"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Narrator Character Direction
                </label>
                <textarea
                  id="master-voice-direction"
                  rows={4}
                  value={voiceDirection}
                  onChange={(e) => setVoiceDirection(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#07080A] px-3.5 py-3 text-xs leading-relaxed text-zinc-200 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleGenerateActiveScene}
                disabled={isCurrentSceneGenerating}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-amber-500 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isCurrentSceneGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Synthesizing {activeScene.sceneNumber}...</span>
                  </>
                ) : (
                  <span>Synthesize {activeScene.sceneNumber}</span>
                )}
              </button>
            </div>

            {/* Key Prop Visual Card */}
            <figure className="overflow-hidden rounded-2xl border border-white/8 bg-[#0F1115]">
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#07080A]">
                {!propImgFailed ? (
                  <img
                    src={activeScene.propImage}
                    alt={activeScene.propAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedPropIds((prev) => ({
                        ...prev,
                        [activeScene.id]: true,
                      }))
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-6 text-center">
                    <span className="font-display italic text-xl text-zinc-400">
                      &ldquo;{activeScene.propQuote}&rdquo;
                    </span>
                  </div>
                )}
              </div>
              <figcaption className="px-5 py-4 space-y-1">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <span>{activeScene.propKicker}</span>
                </div>
                <p className="font-display italic text-lg text-zinc-200">
                  &ldquo;{activeScene.propQuote}&rdquo;
                </p>
              </figcaption>
            </figure>
          </aside>
        </section>
      </main>

      <footer className="border-t border-white/8 py-8">
        <div className="mx-auto flex max-w-[1200px] flex-col sm:flex-row items-center justify-between gap-4 px-6 text-xs text-zinc-500">
          <span>
            {STORY_META.seriesTitle} · {activeScene.sceneNumber} of 9
          </span>
          <a
            href="#top"
            className="text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            Back to top
          </a>
        </div>
      </footer>
    </div>
  );
}
