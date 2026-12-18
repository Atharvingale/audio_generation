import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_VOICES = new Set(["Charon", "Fenrir", "Puck", "Kore", "Zephyr"]);

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

export type SpeakerRole = "Narrator" | "Radio" | "OldMan" | "Protagonist";

interface BeatInput {
  id: string;
  title: string;
  speaker?: SpeakerRole;
  text: string;
  style: string;
  pauseAfter?: boolean;
  whisper?: boolean;
}

interface NarrateRequestBody {
  voice?: string;
  castMode?: "multi" | "single";
  castVoices?: Partial<Record<SpeakerRole, string>>;
  voiceDirection?: string;
  pacing?: "slow" | "measured" | "tight";
  includeBreaths?: boolean;
  beats?: BeatInput[];
}

function sanitizeVoice(candidate: string | undefined, fallback: string): string {
  return candidate && ALLOWED_VOICES.has(candidate) ? candidate : fallback;
}

function formatBeatText(
  beat: BeatInput,
  index: number,
  total: number,
  includeBreaths: boolean,
  pacing: "slow" | "measured" | "tight"
): string {
  let clean = beat.text.trim();
  if (!clean) return "";

  if (includeBreaths && index > 0) {
    clean = `<breath> ${clean}`;
  }

  if (beat.pauseAfter && index < total - 1) {
    if (pacing === "slow") {
      clean = `${clean} ... ... <breath>`;
    } else if (pacing === "measured") {
      clean = `${clean} ... <breath>`;
    } else {
      clean = `${clean} ...`;
    }
  }

  return clean;
}

function buildBeatStyle(
  beat: BeatInput,
  speakerRole: SpeakerRole,
  voiceDirection: string,
  pacing: "slow" | "measured" | "tight",
  castMode: "multi" | "single"
): string {
  const pacingHint =
    pacing === "slow"
      ? "Slow, deliberate pacing with unhurried dramatic pauses."
      : pacing === "measured"
        ? "Controlled, measured thriller pacing with natural pauses."
        : "Focused, slightly tighter narrative pacing while remaining composed.";

  const whisperHint = beat.whisper
    ? "Drop into an intimate, chilling, quiet whisper."
    : "";

  let roleHint = voiceDirection.trim();
  if (castMode === "multi" && speakerRole !== "Narrator") {
    if (speakerRole === "Radio") {
      roleHint =
        "Urgent, weathered American man speaking over an old emergency shortwave radio, serious warning tone, crisp diction.";
    } else if (speakerRole === "OldMan") {
      roleHint =
        "Older, tired, knowing male voice with quiet gravity, gentle sorrow, and chilling calm.";
    } else if (speakerRole === "Protagonist") {
      roleHint =
        "Tense, shaken younger American male voice, breathless urgency and disbelief.";
    }
  }

  return [roleHint, beat.style.trim(), pacingHint, whisperHint]
    .filter(Boolean)
    .join(" ");
}

async function generateTTSWithRetry(
  params: Parameters<typeof audioAi.interactions.create>[0] & { stream?: false },
  maxRetries = 2
) {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await audioAi.interactions.create({ ...params, stream: false });
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: number }).status)
          : 0;
      const isRetryable = status === 429 || status === 503 || status === 500;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      const backoffMs = 800 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/narrate", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            "GEMINI_API_KEY is not configured. Please check Settings > Secrets.",
        });
        return;
      }

      const body = req.body as NarrateRequestBody;
      const primaryVoice = sanitizeVoice(body.voice, "Charon");
      const castMode: "multi" | "single" =
        body.castMode === "single" ? "single" : "multi";

      const castVoiceMap: Record<SpeakerRole, string> = {
        Narrator: sanitizeVoice(body.castVoices?.Narrator, primaryVoice),
        Radio: sanitizeVoice(body.castVoices?.Radio, "Puck"),
        OldMan: sanitizeVoice(body.castVoices?.OldMan, "Fenrir"),
        Protagonist: sanitizeVoice(body.castVoices?.Protagonist, "Zephyr"),
      };

      const voiceDirection =
        typeof body.voiceDirection === "string" && body.voiceDirection.trim()
          ? body.voiceDirection.trim()
          : "Deep, mature male narrator with a natural American English accent, rich resonant slightly husky voice, cinematic psychological thriller campfire storyteller.";
      const pacing: "slow" | "measured" | "tight" =
        body.pacing === "measured" || body.pacing === "tight"
          ? body.pacing
          : "slow";
      const includeBreaths = body.includeBreaths !== false;
      const beats = Array.isArray(body.beats) ? body.beats : [];

      const activeBeats = beats.filter(
        (b) => typeof b.text === "string" && b.text.trim().length > 0
      );
      if (activeBeats.length === 0) {
        res
          .status(400)
          .json({ error: "Please provide at least one script beat." });
        return;
      }

      const resolvedRoles: SpeakerRole[] = activeBeats.map((b) =>
        castMode === "single"
          ? "Narrator"
          : b.speaker && b.speaker in castVoiceMap
            ? b.speaker
            : "Narrator"
      );
      const uniqueSpeakers = Array.from(new Set(resolvedRoles));
      const useMultiSpeaker =
        castMode === "multi" && uniqueSpeakers.length > 1;

      const inputBlocks = activeBeats.map((beat, index) => {
        const role = resolvedRoles[index];
        const formattedText = formatBeatText(
          beat,
          index,
          activeBeats.length,
          includeBreaths,
          pacing
        );
        const style = buildBeatStyle(
          beat,
          role,
          voiceDirection,
          pacing,
          castMode
        );

        if (useMultiSpeaker) {
          return {
            type: "text" as const,
            text: `${role}: ${formattedText}`,
            annotations: [
              {
                type: "speech_metadata" as const,
                speaker: role,
                style,
              },
            ],
          };
        }

        return {
          type: "text" as const,
          text: formattedText,
          annotations: [
            {
              type: "speech_metadata" as const,
              style,
            },
          ],
        };
      });

      const speechConfig = useMultiSpeaker
        ? {
            speakers: uniqueSpeakers.map((role) => ({
              speaker: role,
              voice: castVoiceMap[role],
            })),
          }
        : [
            {
              language: "en-US",
              voice: castVoiceMap[uniqueSpeakers[0] ?? "Narrator"],
            },
          ];

      const interaction = await generateTTSWithRetry({
        model: "gemini-3.8-flash-tts",
        input: inputBlocks,
        response_format: { type: "audio" },
        generation_config: {
          speech_config: speechConfig,
        },
        store: false,
      });

      const audio =
        interaction && "output_audio" in interaction
          ? interaction.output_audio
          : undefined;
      if (!audio?.data) {
        res.status(502).json({
          error:
            "The narration model completed without returning audio data. Please try again.",
        });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
        voice: castVoiceMap.Narrator,
        multiSpeaker: useMultiSpeaker,
        beatCount: activeBeats.length,
      });
    } catch (err: unknown) {
      console.error("TTS generation error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to synthesize narration.";
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: number }).status) || 500
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build not found");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Nocturne Narration Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Fatal server startup error:", err);
  process.exit(1);
});
