import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import type { ScenePreset } from "../data/scriptPreset";

export type SceneSyncStatus = "idle" | "queued" | "generating" | "ready" | "error";

interface StoryboardRailProps {
  scenes: ScenePreset[];
  activeSceneId: string;
  sceneStatusMap: Record<string, SceneSyncStatus>;
  onSelectScene: (sceneId: string) => void;
}

export function StoryboardRail({
  scenes,
  activeSceneId,
  sceneStatusMap,
  onSelectScene,
}: StoryboardRailProps) {
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>(
    {}
  );

  return (
    <div
      role="tablist"
      aria-label="9-scene story filmstrip"
      className="flex gap-3 overflow-x-auto pb-2 pt-1 snap-x"
    >
      {scenes.map((scene) => {
        const isActive = scene.id === activeSceneId;
        const status = sceneStatusMap[scene.id] ?? "idle";
        const thumbFailed = Boolean(failedThumbIds[scene.id]);

        return (
          <button
            key={scene.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectScene(scene.id)}
            className={`group snap-start shrink-0 w-48 text-left rounded-xl border p-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 ${
              isActive
                ? "border-amber-500/80 bg-amber-500/[0.08]"
                : "border-white/8 bg-[#0F1115] hover:border-white/20"
            }`}
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-[#07080A]">
              {!thumbFailed ? (
                <img
                  src={scene.heroImage}
                  alt={scene.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedThumbIds((prev) => ({
                      ...prev,
                      [scene.id]: true,
                    }))
                  }
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-2 text-center">
                  <span className="font-display text-xs text-zinc-400">
                    {scene.sceneNumber}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[11px] font-mono-tabular text-zinc-200">
                <span>{scene.timecode}</span>
                {status === "ready" && (
                  <Check className="h-3.5 w-3.5 text-amber-400" aria-label="Audio ready" />
                )}
                {status === "generating" && (
                  <Loader2 className="h-3.5 w-3.5 text-amber-400 animate-spin" aria-label="Synthesizing" />
                )}
              </div>
            </div>

            <div className="mt-2 px-1">
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <span className={isActive ? "text-amber-400 font-semibold" : ""}>
                  {scene.sceneNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {status === "ready"
                    ? "Audio Ready"
                    : status === "generating"
                      ? "Synthesizing"
                      : status === "queued"
                        ? "Queued"
                        : status === "error"
                          ? "Retry Needed"
                          : "Script Ready"}
                </span>
              </div>
              <div className="mt-0.5 text-xs font-medium text-zinc-100 truncate">
                {scene.title}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
