import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { GoogleGenAI } from "@google/genai";
import type {
  ActionMode,
  BetrayalMeters,
  CouncilArgument,
  CouncilorId,
  CouncilorProfile,
  CouncilorVisibilityStatus,
  GameOverState,
  PublicGameState,
  RealmStats,
  Season,
  SecretIntelEntry,
  TurnAIResponse,
} from "./src/types/game.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const MAX_TURNS = 10;

const SEASONS: Season[] = ["Autumn", "Winter", "Spring", "Summer"];

const COUNCILOR_META: Record<
  CouncilorId,
  { name: string; title: string; house: string; archetype: string; voice: string }
> = {
  whisperers: {
    name: "Lord Malakor Vance",
    title: "Master of Whisperers",
    house: "House Vance of Oldtown",
    archetype: "Speaks in riddles and hints; values secrets and leverage.",
    voice: "Charon",
  },
  coin: {
    name: "Lord Aurelius Lann",
    title: "Master of Coin",
    house: "House Lann of Casterly",
    archetype: "Cold, pragmatic financier; values gold and debt repayment.",
    voice: "Puck",
  },
  war: {
    name: "Ser Torvald Clegane",
    title: "Master of War",
    house: "House Clegane of Ironhold",
    archetype: "Blunt, aggressive commander; values military strength and fear.",
    voice: "Fenrir",
  },
  faith: {
    name: "High Septon Corvin",
    title: "Voice of the Faith",
    house: "The Starry Sept",
    archetype: "Pious, manipulative moralist; values church authority and order.",
    voice: "Kore",
  },
};

const SYSTEM_INSTRUCTION = `You are the Game Master of *The Iron Council*, a political strategy and betrayal game inspired by *Game of Thrones*.
Every turn, you present a tense political crisis, have 3 of the 4 Small Councilors debate opposing sides in character (weaving in subtle lies, self-interest, or hidden clues), and resolve the player's previous action.

The 4 Small Councilors (use these exact councilor_id and councilor_name values):
1. "whisperers" — Lord Malakor Vance, Master of Whisperers: Speaks in riddles and hints; values secrets and leverage. Betrayal rises if excluded from intelligence or if the Crown acts recklessly without consulting him.
2. "coin" — Lord Aurelius Lann, Master of Coin: Cold, pragmatic financier; values gold and debt repayment. Betrayal rises if Treasury drops below 30 or the Crown funds populist handouts.
3. "war" — Ser Torvald Clegane, Master of War: Blunt, aggressive commander; values military strength and fear. Betrayal rises if Army drops below 30 or the Crown shows weakness to rival houses.
4. "faith" — High Septon Corvin, Voice of the Faith: Pious, manipulative moralist; values church authority and public order. Betrayal rises if Public Loyalty drops or the Crown rules through pure cruelty.

Rules:
- Never reveal a councilor's exact betrayal_meter in the narrative text.
- Reward sharp player questions, interrogations, or secret deals with concrete betrayal_clue discoveries implicating a plotting councilor (or clearing an innocent one).
- Keep all narrative text punchy, atmospheric, and concise (under 220 words total per turn across outcome_summary, crisis_description, and the 3 council_arguments).
- Each council_arguments entry must belong to one of the 4 councilors (provide exactly 3 arguments per turn, skipping any neutralized councilor if one exists).
- Return ONLY valid JSON matching the required schema.`;

const VEX_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "outcome_summary",
    "crisis_title",
    "crisis_description",
    "council_arguments",
    "stat_deltas",
    "betrayal_deltas",
    "betrayal_clue",
    "game_over",
    "epilogue",
  ],
  properties: {
    outcome_summary: { type: "string" },
    crisis_title: { type: "string" },
    crisis_description: { type: "string" },
    council_arguments: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["councilor_id", "councilor_name", "title", "statement"],
        properties: {
          councilor_id: {
            type: "string",
            enum: ["whisperers", "coin", "war", "faith"],
          },
          councilor_name: { type: "string" },
          title: { type: "string" },
          statement: { type: "string" },
        },
      },
    },
    stat_deltas: {
      type: "object",
      additionalProperties: false,
      required: ["treasury", "army", "loyalty", "authority"],
      properties: {
        treasury: { type: "integer" },
        army: { type: "integer" },
        loyalty: { type: "integer" },
        authority: { type: "integer" },
      },
    },
    betrayal_deltas: {
      type: "object",
      additionalProperties: false,
      required: ["whisperers", "coin", "war", "faith"],
      properties: {
        whisperers: { type: "integer" },
        coin: { type: "integer" },
        war: { type: "integer" },
        faith: { type: "integer" },
      },
    },
    betrayal_clue: { type: ["string", "null"] },
    game_over: {
      type: "string",
      enum: ["continue", "win", "coup", "collapse"],
    },
    epilogue: { type: ["string", "null"] },
  },
};

const GEMINI_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "outcome_summary",
    "crisis_title",
    "crisis_description",
    "council_arguments",
    "stat_deltas",
    "betrayal_deltas",
    "betrayal_clue",
    "game_over",
    "epilogue",
  ],
  properties: {
    outcome_summary: { type: "string" },
    crisis_title: { type: "string" },
    crisis_description: { type: "string" },
    council_arguments: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["councilor_id", "councilor_name", "title", "statement"],
        properties: {
          councilor_id: {
            type: "string",
            enum: ["whisperers", "coin", "war", "faith"],
          },
          councilor_name: { type: "string" },
          title: { type: "string" },
          statement: { type: "string" },
        },
      },
    },
    stat_deltas: {
      type: "object",
      additionalProperties: false,
      required: ["treasury", "army", "loyalty", "authority"],
      properties: {
        treasury: { type: "integer" },
        army: { type: "integer" },
        loyalty: { type: "integer" },
        authority: { type: "integer" },
      },
    },
    betrayal_deltas: {
      type: "object",
      additionalProperties: false,
      required: ["whisperers", "coin", "war", "faith"],
      properties: {
        whisperers: { type: "integer" },
        coin: { type: "integer" },
        war: { type: "integer" },
        faith: { type: "integer" },
      },
    },
    betrayal_clue: {
      type: "string",
      description: "A discovered clue implicating or clearing a councilor, or empty string if none.",
    },
    game_over: {
      type: "string",
      enum: ["continue", "win", "coup", "collapse"],
    },
    epilogue: {
      type: "string",
      description: "Final chronicle epilogue if game_over is not continue, otherwise empty string.",
    },
  },
};

interface ServerGameState {
  sessionId: string;
  turn: number;
  season: Season;
  stats: RealmStats;
  lastStatDeltas: RealmStats;
  betrayalMeters: BetrayalMeters;
  statuses: Record<CouncilorId, CouncilorVisibilityStatus>;
  outcomeSummary: string;
  crisisTitle: string;
  crisisDescription: string;
  councilArguments: CouncilArgument[];
  intel: SecretIntelEntry[];
  gameOver: GameOverState;
  epilogue: string | null;
  traitorRevealed: CouncilorId | null;
  previousResponseId?: string;
  previousInteractionId?: string;
  history: Array<{
    turn: number;
    mode: ActionMode;
    target?: CouncilorId;
    actionText: string;
    outcomeSummary: string;
  }>;
  updatedAt: number;
}

const sessions = new Map<string, ServerGameState>();
let latestSessionId: string | null = null;

function getStateCipherKey(): Buffer {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.GEMINI_API_KEY ||
    process.env.VEX_API_KEY ||
    "iron-council-local-fallback";
  return crypto.createHash("sha256").update(secret).digest();
}

function sealState(state: ServerGameState): string {
  const key = getStateCipherKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(state), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function unsealState(token: unknown): ServerGameState | null {
  if (typeof token !== "string" || !token) return null;
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", getStateCipherKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
    return JSON.parse(decrypted) as ServerGameState;
  } catch {
    return null;
  }
}

// Lazily instantiated Gemini clients (server-side only)
let geminiClient: GoogleGenAI | null = null;
let geminiAudioClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return geminiClient;
}

function getGeminiAudioClient(): GoogleGenAI {
  if (!geminiAudioClient) {
    geminiAudioClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return geminiAudioClient;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function seasonForTurn(turn: number): Season {
  return SEASONS[(turn - 1) % SEASONS.length];
}

function normalizeNullableText(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (
    !trimmed ||
    trimmed.toLowerCase() === "null" ||
    trimmed.toLowerCase() === "none" ||
    trimmed.toLowerCase() === "n/a"
  ) {
    return null;
  }
  return trimmed;
}

function toPublicState(state: ServerGameState): PublicGameState {
  const councilors: CouncilorProfile[] = (
    ["whisperers", "coin", "war", "faith"] as CouncilorId[]
  ).map((id) => ({
    id,
    name: COUNCILOR_META[id].name,
    title: COUNCILOR_META[id].title,
    house: COUNCILOR_META[id].house,
    archetype: COUNCILOR_META[id].archetype,
    status: state.statuses[id],
  }));

  const publicState: PublicGameState = {
    sessionId: state.sessionId,
    turn: state.turn,
    maxTurns: MAX_TURNS,
    season: state.season,
    stats: { ...state.stats },
    lastStatDeltas: { ...state.lastStatDeltas },
    councilors,
    outcomeSummary: state.outcomeSummary,
    crisisTitle: state.crisisTitle,
    crisisDescription: state.crisisDescription,
    councilArguments: state.councilArguments,
    intel: state.intel,
    gameOver: state.gameOver,
    epilogue: state.epilogue,
    historyCount: state.history.length,
    stateToken: sealState(state),
  };

  if (state.gameOver !== "continue") {
    publicState.finalBetrayalMeters = { ...state.betrayalMeters };
    publicState.traitorRevealed = state.traitorRevealed;
  }

  return publicState;
}

function extractVexOutputText(data: Record<string, unknown>): string {
  if (typeof data.output_text === "string" && data.output_text.trim()) {
    return data.output_text;
  }
  if (Array.isArray(data.output)) {
    for (const item of data.output) {
      if (item && typeof item === "object" && "content" in item && Array.isArray(item.content)) {
        for (const block of item.content) {
          if (block && typeof block === "object" && "text" in block && typeof block.text === "string") {
            return block.text;
          }
        }
      }
    }
  }
  throw new Error("Upstream VexAPI response did not contain structured JSON text.");
}

async function callGameMasterAI(params: {
  prompt: string;
  highStakes: boolean;
  previousResponseId?: string;
  previousInteractionId?: string;
}): Promise<{
  parsed: TurnAIResponse;
  responseId?: string;
  interactionId?: string;
}> {
  const vexKey = process.env.VEX_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (vexKey) {
    const model = params.highStakes ? "perceptix-vex-amber-2.0" : "photon-lite-latest";
    const body: Record<string, unknown> = {
      model,
      instructions: SYSTEM_INSTRUCTION,
      input: params.prompt,
      text: {
        format: {
          type: "json_schema",
          name: "iron_council_turn",
          strict: true,
          schema: VEX_JSON_SCHEMA,
        },
      },
    };
    if (params.previousResponseId) {
      body.previous_response_id = params.previousResponseId;
    }

    const res = await fetch("https://api.arioron.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${vexKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`VexAPI error (${res.status}): ${errText}`);
    }

    const json = (await res.json()) as Record<string, unknown>;
    const rawText = extractVexOutputText(json);
    const parsed = JSON.parse(rawText) as TurnAIResponse;
    return {
      parsed,
      responseId: typeof json.id === "string" ? json.id : undefined,
    };
  }

  if (!geminiKey || geminiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "AI API key is not configured. Add GEMINI_API_KEY or VEX_API_KEY in Settings > Secrets."
    );
  }

  const ai = getGeminiClient();
  const runGemini = async (prevId?: string) => {
    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      input: params.prompt,
      system_instruction: SYSTEM_INSTRUCTION,
      previous_interaction_id: prevId,
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: GEMINI_JSON_SCHEMA,
      },
    });
    const text = interaction.output_text?.trim();
    if (!text) {
      throw new Error("Gemini returned an empty turn response.");
    }
    const parsed = JSON.parse(text) as TurnAIResponse;
    return {
      parsed,
      interactionId: interaction.id,
    };
  };

  try {
    return await runGemini(params.previousInteractionId);
  } catch (err) {
    // If previous_interaction_id expired, retry once statelessly (compact state is already in prompt)
    if (params.previousInteractionId) {
      return await runGemini(undefined);
    }
    throw err;
  }
}

function inferImplicatedCouncilor(
  clue: string,
  target: CouncilorId | undefined,
  meters: BetrayalMeters
): CouncilorId | undefined {
  const lower = clue.toLowerCase();
  if (lower.includes("malakor") || lower.includes("vance") || lower.includes("whisper")) {
    return "whisperers";
  }
  if (lower.includes("aurelius") || lower.includes("lann") || lower.includes("coin") || lower.includes("gold")) {
    return "coin";
  }
  if (lower.includes("torvald") || lower.includes("clegane") || lower.includes("war") || lower.includes("garrison")) {
    return "war";
  }
  if (lower.includes("corvin") || lower.includes("septon") || lower.includes("faith")) {
    return "faith";
  }
  if (target) return target;
  // Otherwise pick the highest-betrayal councilor
  const entries = Object.entries(meters) as Array<[CouncilorId, number]>;
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0]?.[0];
}

function pickHighestTraitor(meters: BetrayalMeters, statuses: Record<CouncilorId, CouncilorVisibilityStatus>): CouncilorId {
  const candidates = (Object.entries(meters) as Array<[CouncilorId, number]>)
    .filter(([id]) => statuses[id] !== "Neutralized")
    .sort((a, b) => b[1] - a[1]);
  return candidates[0]?.[0] ?? "whisperers";
}

function sanitizeArguments(args: CouncilArgument[], statuses: Record<CouncilorId, CouncilorVisibilityStatus>): CouncilArgument[] {
  const validIds = new Set<CouncilorId>(["whisperers", "coin", "war", "faith"]);
  const seen = new Set<CouncilorId>();
  const cleaned: CouncilArgument[] = [];

  for (const arg of args) {
    if (!validIds.has(arg.councilor_id) || seen.has(arg.councilor_id)) continue;
    if (statuses[arg.councilor_id] === "Neutralized") continue;
    seen.add(arg.councilor_id);
    cleaned.push({
      councilor_id: arg.councilor_id,
      councilor_name: COUNCILOR_META[arg.councilor_id].name,
      title: COUNCILOR_META[arg.councilor_id].title,
      statement: arg.statement.trim(),
    });
  }

  return cleaned.slice(0, 3);
}

const app = express();
app.use(express.json({ limit: "256kb" }));

// Start a new reign (Turn 1)
app.post("/api/game/new", async (_req, res) => {
  try {
    const sessionId = crypto.randomUUID();
    const initialStats: RealmStats = {
      treasury: 60,
      army: 60,
      loyalty: 60,
      authority: 60,
    };

    // Randomize subtle starting intrigue so every reign has a distinct conspirator lean
    const seeds: CouncilorId[] = ["whisperers", "coin", "war", "faith"];
    const primaryConspirator = seeds[crypto.randomInt(0, seeds.length)];
    const initialBetrayal: BetrayalMeters = {
      whisperers: primaryConspirator === "whisperers" ? 32 : 14,
      coin: primaryConspirator === "coin" ? 32 : 14,
      war: primaryConspirator === "war" ? 32 : 14,
      faith: primaryConspirator === "faith" ? 32 : 14,
    };

    const prompt = `Begin a brand new 10-turn reign for Turn 1 (Season: Autumn).
Initial Realm Stats: Treasury 60, Army 60, Public Loyalty 60, Crown Authority 60.
Hidden Secret Conspirator Seed (never state openly): ${COUNCILOR_META[primaryConspirator].name} (${primaryConspirator}) begins slightly disgruntled (betrayal ${initialBetrayal[primaryConspirator]}).

Generate the opening crisis of the reign:
- outcome_summary: Set the scene in the Small Council chamber on the first morning of the new monarch's rule (2 sentences).
- crisis_title & crisis_description: A gripping first political crisis threatening the realm.
- council_arguments: Exactly 3 of the 4 councilors arguing conflicting positions with subtle self-interest.
- stat_deltas: { treasury: 0, army: 0, loyalty: 0, authority: 0 }
- betrayal_deltas: { whisperers: 0, coin: 0, war: 0, faith: 0 }
- betrayal_clue: null or empty string
- game_over: "continue"
- epilogue: null or empty string`;

    const aiResult = await callGameMasterAI({
      prompt,
      highStakes: false,
    });

    const statuses: Record<CouncilorId, CouncilorVisibilityStatus> = {
      whisperers: "Guarded",
      coin: "Guarded",
      war: "Guarded",
      faith: "Guarded",
    };

    const newState: ServerGameState = {
      sessionId,
      turn: 1,
      season: "Autumn",
      stats: initialStats,
      lastStatDeltas: { treasury: 0, army: 0, loyalty: 0, authority: 0 },
      betrayalMeters: initialBetrayal,
      statuses,
      outcomeSummary: aiResult.parsed.outcome_summary,
      crisisTitle: aiResult.parsed.crisis_title,
      crisisDescription: aiResult.parsed.crisis_description,
      councilArguments: sanitizeArguments(aiResult.parsed.council_arguments, statuses),
      intel: [],
      gameOver: "continue",
      epilogue: null,
      traitorRevealed: null,
      previousResponseId: aiResult.responseId,
      previousInteractionId: aiResult.interactionId,
      history: [],
      updatedAt: Date.now(),
    };

    sessions.set(sessionId, newState);
    latestSessionId = sessionId;

    res.json(toPublicState(newState));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to initialize a new reign.";
    res.status(500).json({ error: message });
  }
});

// Fetch existing session state
app.get("/api/game/:sessionId", (req, res) => {
  const session = sessions.get(req.params.sessionId);
  if (!session) {
    res.status(404).json({ error: "Reign session not found or expired. Begin a new reign." });
    return;
  }
  res.json(toPublicState(session));
});

// Resolve player turn (1 AI request per turn)
app.post("/api/game/turn", async (req, res) => {
  try {
    const body = req.body as {
      sessionId?: unknown;
      stateToken?: unknown;
      mode?: unknown;
      targetCouncilor?: unknown;
      actionText?: unknown;
    };

    if (typeof body.sessionId !== "string") {
      res.status(404).json({ error: "Active reign session not found. Start a new reign." });
      return;
    }

    let state = sessions.get(body.sessionId);
    if (!state) {
      const restored = unsealState(body.stateToken);
      if (restored && restored.sessionId === body.sessionId) {
        state = restored;
        sessions.set(state.sessionId, state);
      }
    }

    if (!state) {
      res.status(404).json({ error: "Active reign session not found. Start a new reign." });
      return;
    }

    if (state.gameOver !== "continue") {
      res.status(400).json({ error: "This reign has already concluded." });
      return;
    }

    const validModes: ActionMode[] = ["decree", "interrogate", "secret_deal", "accuse"];
    const mode: ActionMode = validModes.includes(body.mode as ActionMode)
      ? (body.mode as ActionMode)
      : "decree";

    const validTargets: CouncilorId[] = ["whisperers", "coin", "war", "faith"];
    const targetCouncilor: CouncilorId | undefined = validTargets.includes(
      body.targetCouncilor as CouncilorId
    )
      ? (body.targetCouncilor as CouncilorId)
      : undefined;

    if (mode !== "decree" && !targetCouncilor) {
      res.status(400).json({ error: "Select a councilor to target for this action." });
      return;
    }

    if (targetCouncilor && state.statuses[targetCouncilor] === "Neutralized") {
      res.status(400).json({ error: `${COUNCILOR_META[targetCouncilor].name} has already been neutralized.` });
      return;
    }

    const rawText = typeof body.actionText === "string" ? body.actionText.trim() : "";
    if (!rawText || rawText.length > 600) {
      res.status(400).json({
        error: "Enter a royal command or inquiry between 1 and 600 characters.",
      });
      return;
    }

    const nextTurn = state.turn + 1;
    const nextSeason = seasonForTurn(nextTurn);
    const isFinalTurn = state.turn >= MAX_TURNS;
    const isHighStakes = isFinalTurn || mode === "accuse";

    const recentHistory = state.history
      .slice(-3)
      .map((h) => `Turn ${h.turn} [${h.mode}]: ${h.actionText} -> ${h.outcomeSummary}`)
      .join("\n");

    const modeDescriptions: Record<ActionMode, string> = {
      decree: "PUBLIC ROYAL DECREE before the full Small Council",
      interrogate: `POINTED INTERROGATION directed at ${targetCouncilor ? COUNCILOR_META[targetCouncilor].name : "a councilor"}`,
      secret_deal: `PRIVATE SECRET DEAL offered to ${targetCouncilor ? COUNCILOR_META[targetCouncilor].name : "a councilor"}`,
      accuse: `FORMAL ACCUSATION OF TREASON against ${targetCouncilor ? COUNCILOR_META[targetCouncilor].name : "a councilor"}`,
    };

    // Determine treason accusation context for the AI without leaking raw numbers to the player
    let accusationContext = "";
    if (mode === "accuse" && targetCouncilor) {
      const targetMeter = state.betrayalMeters[targetCouncilor];
      if (targetMeter >= 60) {
        accusationContext = `CRITICAL GAME RULE: The player formally accused ${COUNCILOR_META[targetCouncilor].name} (${targetCouncilor}), whose hidden betrayal_meter is ${targetMeter} (>= 60, genuinely plotting treason!). Validate their deduction, describe the dramatic arrest/removal of the traitor, and set game_over to "win" if this ends the conspiracy or continue if other threats loom (prefer "win" with a triumphant epilogue if their betrayal >= 65 or turn >= 7).`;
      } else {
        accusationContext = `CRITICAL GAME RULE: The player falsely accused ${COUNCILOR_META[targetCouncilor].name} (${targetCouncilor}), whose hidden betrayal_meter is only ${targetMeter} (< 60, NOT yet treasonous). Make this backfire politically: lower Crown Authority (-12 to -18), spike ${targetCouncilor}'s betrayal_delta (+20 to +28), and describe the council's outrage.`;
      }
    }

    const prompt = `Current State (Turn ${state.turn} of ${MAX_TURNS}, Season: ${state.season}):
Crisis Just Faced: "${state.crisisTitle}" — ${state.crisisDescription}
Current Realm Stats (0-100): Treasury=${state.stats.treasury}, Army=${state.stats.army}, Public Loyalty=${state.stats.loyalty}, Crown Authority=${state.stats.authority}.
Hidden Councilor Betrayal Meters (0-100, NEVER reveal numbers in prose): whisperers=${state.betrayalMeters.whisperers}, coin=${state.betrayalMeters.coin}, war=${state.betrayalMeters.war}, faith=${state.betrayalMeters.faith}.
Neutralized Councilors: ${
      (["whisperers", "coin", "war", "faith"] as CouncilorId[])
        .filter((id) => state.statuses[id] === "Neutralized")
        .join(", ") || "None"
    }.
Known Intel Clues: ${state.intel.map((i) => i.clue).join(" | ") || "None yet"}.
Recent Chronicle:
${recentHistory || "First turn of the reign."}

PLAYER ACTION:
Mode: ${modeDescriptions[mode]}
Command: "${rawText}"
${accusationContext}

Instructions for this resolution:
1. Resolve the player's action in "outcome_summary" (2-3 punchy sentences) and calculate realistic "stat_deltas" (integers between -22 and +22) and "betrayal_deltas" (integers between -18 and +24).
2. If the player used Interrogate or Strike Secret Deal cleverly, or uncovered deceit, provide a concrete 1-sentence "betrayal_clue" pointing toward the highest-plotting councilor (or clearing an innocent one); otherwise set "betrayal_clue" to empty string / null.
3. ${
      isFinalTurn
        ? `This is the FINAL TURN (Turn ${MAX_TURNS}). If the realm survives, set game_over to "win" and write a sweeping 3-sentence "epilogue" detailing the monarch's legacy. Still provide placeholder next crisis text if needed.`
        : `Generate the NEXT crisis for Turn ${nextTurn} (${nextSeason}) in "crisis_title" and "crisis_description", with 3 active councilors debating it in "council_arguments".`
    }`;

    const aiResult = await callGameMasterAI({
      prompt,
      highStakes: isHighStakes,
      previousResponseId: state.previousResponseId,
      previousInteractionId: state.previousInteractionId,
    });

    const aiTurn = aiResult.parsed;

    // Apply bounded stat deltas
    const statDeltas: RealmStats = {
      treasury: clamp(aiTurn.stat_deltas.treasury, -25, 25),
      army: clamp(aiTurn.stat_deltas.army, -25, 25),
      loyalty: clamp(aiTurn.stat_deltas.loyalty, -25, 25),
      authority: clamp(aiTurn.stat_deltas.authority, -25, 25),
    };

    const nextStats: RealmStats = {
      treasury: clamp(state.stats.treasury + statDeltas.treasury, 0, 100),
      army: clamp(state.stats.army + statDeltas.army, 0, 100),
      loyalty: clamp(state.stats.loyalty + statDeltas.loyalty, 0, 100),
      authority: clamp(state.stats.authority + statDeltas.authority, 0, 100),
    };

    // Apply bounded betrayal deltas + deterministic archetype pressures
    const nextBetrayal: BetrayalMeters = {
      whisperers: clamp(
        state.betrayalMeters.whisperers +
          clamp(aiTurn.betrayal_deltas.whisperers, -20, 28) +
          (nextStats.authority < 30 && mode !== "secret_deal" ? 4 : 0),
        0,
        100
      ),
      coin: clamp(
        state.betrayalMeters.coin +
          clamp(aiTurn.betrayal_deltas.coin, -20, 28) +
          (nextStats.treasury < 30 ? 6 : 0),
        0,
        100
      ),
      war: clamp(
        state.betrayalMeters.war +
          clamp(aiTurn.betrayal_deltas.war, -20, 28) +
          (nextStats.army < 30 ? 6 : 0),
        0,
        100
      ),
      faith: clamp(
        state.betrayalMeters.faith +
          clamp(aiTurn.betrayal_deltas.faith, -20, 28) +
          (nextStats.loyalty < 30 ? 6 : 0),
        0,
        100
      ),
    };

    const nextStatuses = { ...state.statuses };

    // Handle accusation results deterministically
    let accusedWin = false;
    if (mode === "accuse" && targetCouncilor) {
      if (state.betrayalMeters[targetCouncilor] >= 60) {
        nextStatuses[targetCouncilor] = "Neutralized";
        nextBetrayal[targetCouncilor] = state.betrayalMeters[targetCouncilor];
        if (aiTurn.game_over === "win" || state.betrayalMeters[targetCouncilor] >= 65) {
          accusedWin = true;
          state.traitorRevealed = targetCouncilor;
        }
      } else {
        // False accusation backfire floor
        if (statDeltas.authority > -10) {
          nextStats.authority = clamp(nextStats.authority - 10, 0, 100);
        }
        nextBetrayal[targetCouncilor] = clamp(
          Math.max(nextBetrayal[targetCouncilor], state.betrayalMeters[targetCouncilor] + 18),
          0,
          100
        );
      }
    }

    // Record discovered intel & update visible status safely (never leaking raw meter)
    const clueText = normalizeNullableText(aiTurn.betrayal_clue);
    const nextIntel = [...state.intel];
    if (clueText) {
      const implicated = inferImplicatedCouncilor(clueText, targetCouncilor, nextBetrayal);
      nextIntel.unshift({
        id: crypto.randomUUID(),
        turn: state.turn,
        season: state.season,
        clue: clueText,
        implicatedCouncilor: implicated,
      });
      if (implicated && nextStatuses[implicated] !== "Neutralized") {
        if (nextBetrayal[implicated] >= 48) {
          nextStatuses[implicated] = "Plotting";
        } else if (nextBetrayal[implicated] <= 24) {
          nextStatuses[implicated] = "Loyal";
        }
      }
    }

    // Interrogate gives an immediate read if target wasn't neutralized
    if (mode === "interrogate" && targetCouncilor && nextStatuses[targetCouncilor] !== "Neutralized") {
      if (nextBetrayal[targetCouncilor] >= 55) {
        nextStatuses[targetCouncilor] = "Plotting";
      } else if (nextBetrayal[targetCouncilor] <= 22) {
        nextStatuses[targetCouncilor] = "Loyal";
      }
    }

    // Determine authoritative game_over state
    let resolvedGameOver: GameOverState = "continue";
    const anyStatCollapsed =
      nextStats.treasury <= 0 ||
      nextStats.army <= 0 ||
      nextStats.loyalty <= 0 ||
      nextStats.authority <= 0;

    const coupCouncilor = (["whisperers", "coin", "war", "faith"] as CouncilorId[]).find(
      (id) => nextStatuses[id] !== "Neutralized" && nextBetrayal[id] >= 100
    );

    if (anyStatCollapsed) {
      resolvedGameOver = "collapse";
    } else if (coupCouncilor) {
      resolvedGameOver = "coup";
      state.traitorRevealed = coupCouncilor;
    } else if (accusedWin || isFinalTurn || aiTurn.game_over === "win") {
      resolvedGameOver = "win";
      if (!state.traitorRevealed) {
        state.traitorRevealed = pickHighestTraitor(nextBetrayal, nextStatuses);
      }
    } else if (aiTurn.game_over === "coup") {
      resolvedGameOver = "coup";
      state.traitorRevealed = pickHighestTraitor(nextBetrayal, nextStatuses);
    } else if (aiTurn.game_over === "collapse") {
      resolvedGameOver = "collapse";
    }

    let resolvedEpilogue = normalizeNullableText(aiTurn.epilogue);
    if (resolvedGameOver !== "continue" && !resolvedEpilogue) {
      if (resolvedGameOver === "win") {
        resolvedEpilogue =
          "Through steel nerves and sharper counsel, you outlasted the whispers in the dark. The banners of the realm stand unbroken beneath the Iron Throne.";
      } else if (resolvedGameOver === "coup") {
        const traitorName = state.traitorRevealed
          ? COUNCILOR_META[state.traitorRevealed].name
          : "a sworn councilor";
        resolvedEpilogue = `Before dawn broke over the Red Keep, ${traitorName} struck. Sealed chambers turned to cold iron, and your reign ended in whispered betrayal.`;
      } else {
        resolvedEpilogue =
          "With the realm's pillars hollowed out, neither gold, steel, nor faith could hold the crown together. The Iron Council fractured into civil war.";
      }
    }

    state.history.push({
      turn: state.turn,
      mode,
      target: targetCouncilor,
      actionText: rawText,
      outcomeSummary: aiTurn.outcome_summary,
    });

    state.turn = resolvedGameOver === "continue" ? nextTurn : state.turn;
    state.season = resolvedGameOver === "continue" ? nextSeason : state.season;
    state.stats = nextStats;
    state.lastStatDeltas = statDeltas;
    state.betrayalMeters = nextBetrayal;
    state.statuses = nextStatuses;
    state.outcomeSummary = aiTurn.outcome_summary;
    state.crisisTitle = aiTurn.crisis_title;
    state.crisisDescription = aiTurn.crisis_description;
    state.councilArguments = sanitizeArguments(aiTurn.council_arguments, nextStatuses);
    state.intel = nextIntel;
    state.gameOver = resolvedGameOver;
    state.epilogue = resolvedEpilogue;
    state.previousResponseId = aiResult.responseId ?? state.previousResponseId;
    state.previousInteractionId = aiResult.interactionId ?? state.previousInteractionId;
    state.updatedAt = Date.now();

    latestSessionId = state.sessionId;
    res.json(toPublicState(state));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to resolve council turn.";
    res.status(500).json({ error: message });
  }
});

// Expressive Voice TTS endpoint (supports VexAPI /v1/audio/speech or Gemini TTS)
app.post("/api/tts", async (req, res) => {
  try {
    const body = req.body as { text?: unknown; councilorId?: unknown };
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 900) {
      res.status(400).json({ error: "Provide between 1 and 900 characters of text to narrate." });
      return;
    }

    const councilorId = (["whisperers", "coin", "war", "faith"] as CouncilorId[]).includes(
      body.councilorId as CouncilorId
    )
      ? (body.councilorId as CouncilorId)
      : undefined;

    const voice = councilorId ? COUNCILOR_META[councilorId].voice : "Zephyr";
    const style = councilorId
      ? `In-character dark fantasy royal advisor (${COUNCILOR_META[councilorId].title}), measured and dramatic`
      : "Grave, atmospheric medieval royal chronicler";

    const vexKey = process.env.VEX_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    if (vexKey) {
      const ttsRes = await fetch("https://api.arioron.com/v1/audio/speech", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${vexKey}`,
        },
        body: JSON.stringify({
          model: "tts-1",
          voice,
          input: text,
          response_format: "mp3",
        }),
      });
      if (!ttsRes.ok) {
        const errText = await ttsRes.text().catch(() => ttsRes.statusText);
        throw new Error(`VexAPI TTS error (${ttsRes.status}): ${errText}`);
      }
      const arrayBuf = await ttsRes.arrayBuffer();
      const base64 = Buffer.from(arrayBuf).toString("base64");
      res.json({ audioBase64: base64, mimeType: "audio/mpeg" });
      return;
    }

    if (!geminiKey || geminiKey === "MY_GEMINI_API_KEY") {
      res.status(400).json({
        error: "Voice narration requires GEMINI_API_KEY or VEX_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const audioAi = getGeminiAudioClient();
    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text,
          annotations: [
            {
              type: "speech_metadata",
              style,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: "en-US",
            voice,
          },
        ],
      },
      store: false,
    });

    const audioData = interaction.output_audio?.data;
    if (!audioData) {
      throw new Error("Audio narration returned no audio stream.");
    }

    res.json({
      audioBase64: audioData,
      mimeType: interaction.output_audio?.mime_type || "audio/wav",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to synthesize councilor voice.";
    res.status(500).json({ error: message });
  }
});

// Lightweight Remote MCP Companion Endpoint (/mcp)
app.get("/mcp", (_req, res) => {
  res.json({
    name: "the-iron-council-mcp",
    version: "1.0.0",
    description: "Read live realm status and secret intel from The Iron Council.",
    tools: ["get_realm_status", "read_secret_intel"],
  });
});

app.post("/mcp", (req, res) => {
  const rpc = req.body as {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: { name?: string; arguments?: { sessionId?: string } };
  };

  const id = rpc.id ?? null;

  if (rpc.method === "initialize") {
    res.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "the-iron-council-mcp", version: "1.0.0" },
      },
    });
    return;
  }

  if (rpc.method === "tools/list") {
    res.json({
      jsonrpc: "2.0",
      id,
      result: {
        tools: [
          {
            name: "get_realm_status",
            description:
              "Get the current turn, season, realm bars (Treasury, Army, Loyalty, Authority), crisis dilemma, and councilor statuses.",
            inputSchema: {
              type: "object",
              properties: {
                sessionId: { type: "string", description: "Optional active reign session ID." },
              },
            },
          },
          {
            name: "read_secret_intel",
            description: "Read all discovered betrayal clues and intercepted whispers for the active reign.",
            inputSchema: {
              type: "object",
              properties: {
                sessionId: { type: "string", description: "Optional active reign session ID." },
              },
            },
          },
        ],
      },
    });
    return;
  }

  if (rpc.method === "tools/call") {
    const requestedId = rpc.params?.arguments?.sessionId || latestSessionId;
    const session = requestedId ? sessions.get(requestedId) : undefined;
    if (!session) {
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: "No active reign session found." }],
          isError: true,
        },
      });
      return;
    }

    const publicView = toPublicState(session);
    if (rpc.params?.name === "get_realm_status") {
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  turn: publicView.turn,
                  maxTurns: publicView.maxTurns,
                  season: publicView.season,
                  stats: publicView.stats,
                  crisisTitle: publicView.crisisTitle,
                  crisisDescription: publicView.crisisDescription,
                  councilors: publicView.councilors.map((c) => ({
                    name: c.name,
                    title: c.title,
                    status: c.status,
                  })),
                  gameOver: publicView.gameOver,
                },
                null,
                2
              ),
            },
          ],
        },
      });
      return;
    }

    if (rpc.params?.name === "read_secret_intel") {
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  turn: publicView.turn,
                  discoveredClues: publicView.intel,
                },
                null,
                2
              ),
            },
          ],
        },
      });
      return;
    }

    res.json({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: "Unknown MCP tool name." },
    });
    return;
  }

  res.json({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: "Unsupported MCP method." },
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`The Iron Council server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}

export { app };
export default app;
