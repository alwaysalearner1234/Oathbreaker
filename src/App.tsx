import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type {
  ActionMode,
  CouncilorId,
  PublicGameState,
  ReignRecord,
} from "./types/game";
import { CouncilorSigil, IronCrownSigil, WaxSealIcon } from "./components/Sigils";
import { RealmSidebar } from "./components/RealmSidebar";
import { CouncilChamber } from "./components/CouncilChamber";
import {
  EpilogueModal,
  HowToPlayModal,
  ReignHistoryModal,
} from "./components/Modals";
import { playChimeSound, playSealSound } from "./utils/soundFx";

const HISTORY_STORAGE_KEY = "iron_council_reigns_v1";
const SESSION_STORAGE_KEY = "iron_council_active_session";
const THEME_STORAGE_KEY = "iron_council_theme";

const PREVIEW_COUNCILORS: Array<{
  id: CouncilorId;
  name: string;
  title: string;
  maxim: string;
}> = [
  {
    id: "whisperers",
    name: "Lord Malakor Vance",
    title: "Master of Whisperers",
    maxim: "Knows every secret in the keep; never forgive him being left in the dark.",
  },
  {
    id: "coin",
    name: "Lord Aurelius Lann",
    title: "Master of Coin",
    maxim: "Guards the royal coffers; turns cold if the Treasury falls below 30.",
  },
  {
    id: "war",
    name: "Ser Torvald Clegane",
    title: "Master of War",
    maxim: "Respects steel and resolve; plots if the Army weakens or the Crown blinks.",
  },
  {
    id: "faith",
    name: "High Septon Corvin",
    title: "Voice of the Faith",
    maxim: "Commands the streets; turns treacherous if Public Loyalty crumbles.",
  },
];

function loadReignHistory(): ReignRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ReignRecord[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === "dark";
    } catch {
      return false;
    }
  });

  const [gameState, setGameState] = useState<PublicGameState | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [actionMode, setActionMode] = useState<ActionMode>("decree");
  const [selectedTarget, setSelectedTarget] = useState<CouncilorId>("whisperers");
  const [actionText, setActionText] = useState("");

  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showEpilogue, setShowEpilogue] = useState(false);
  const [reignHistory, setReignHistory] = useState<ReignRecord[]>(loadReignHistory);

  const [voiceNarrationEnabled, setVoiceNarrationEnabled] = useState(false);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const recordedSessionsRef = useRef<Set<string>>(new Set());

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  const stopAudio = useCallback(() => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    setSpeakingKey(null);
  }, []);

  const handleSpeak = useCallback(
    async (key: string, text: string, councilorId?: CouncilorId) => {
      stopAudio();
      setSpeakingKey(key);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, councilorId }),
        });
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };
        if (!res.ok || !data.audioBase64) {
          throw new Error(data.error || "Voice narration unavailable.");
        }
        const audio = new Audio(
          `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`
        );
        activeAudioRef.current = audio;
        audio.onended = () => {
          setSpeakingKey(null);
          activeAudioRef.current = null;
        };
        audio.onerror = () => {
          setSpeakingKey(null);
          activeAudioRef.current = null;
        };
        await audio.play();
      } catch (err) {
        setSpeakingKey(null);
        setErrorMessage(
          err instanceof Error ? err.message : "Could not play voice narration."
        );
      }
    },
    [stopAudio]
  );

  // Restore active session from sessionStorage if available
  useEffect(() => {
    const savedId = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!savedId) return;

    let cancelled = false;
    setIsInitializing(true);
    fetch(`/api/game/${encodeURIComponent(savedId)}`)
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as PublicGameState;
      })
      .then((data) => {
        if (!cancelled && data) {
          setGameState(data);
          if (data.gameOver !== "continue") {
            setShowEpilogue(true);
          }
        }
      })
      .catch(() => {
        // Ignore stale session restore failures
      })
      .finally(() => {
        if (!cancelled) setIsInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Ensure selectedTarget always points to a non-neutralized councilor
  useEffect(() => {
    if (!gameState) return;
    const current = gameState.councilors.find((c) => c.id === selectedTarget);
    if (!current || current.status === "Neutralized") {
      const firstActive = gameState.councilors.find((c) => c.status !== "Neutralized");
      if (firstActive) {
        setSelectedTarget(firstActive.id);
      }
    }
  }, [gameState, selectedTarget]);

  // Save completed reigns to localStorage once
  const recordCompletedReign = useCallback((state: PublicGameState) => {
    if (state.gameOver === "continue") return;
    if (recordedSessionsRef.current.has(state.sessionId)) return;
    recordedSessionsRef.current.add(state.sessionId);

    const record: ReignRecord = {
      id: state.sessionId,
      rulerTitle: "Monarch of the Iron Throne",
      turnsSurvived: state.turn,
      outcome: state.gameOver,
      finalStats: state.stats,
      epilogue: state.epilogue || "The reign concluded.",
      completedAt: new Date().toISOString(),
    };

    setReignHistory((prev) => {
      const updated = [record, ...prev.filter((r) => r.id !== record.id)].slice(0, 20);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  const startNewReign = useCallback(async () => {
    stopAudio();
    setErrorMessage(null);
    setIsInitializing(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch("/api/game/new", {
        method: "POST",
        signal: controller.signal,
      });
      const data = (await res.json()) as PublicGameState & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to summon the Small Council.");
      }
      setGameState(data);
      setActionMode("decree");
      setActionText("");
      setShowEpilogue(false);
      sessionStorage.setItem(SESSION_STORAGE_KEY, data.sessionId);
      playChimeSound(true);

      if (voiceNarrationEnabled) {
        void handleSpeak("crisis", `${data.crisisTitle}. ${data.crisisDescription}`);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setErrorMessage("The Small Council took too long to respond. Please try again.");
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to start a new reign."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsInitializing(false);
    }
  }, [handleSpeak, stopAudio, voiceNarrationEnabled]);

  const submitTurn = useCallback(async () => {
    if (!gameState || isSubmitting || !actionText.trim()) return;
    stopAudio();
    playSealSound();
    setErrorMessage(null);
    setIsSubmitting(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const res = await fetch("/api/game/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          sessionId: gameState.sessionId,
          stateToken: gameState.stateToken,
          mode: actionMode,
          targetCouncilor: actionMode === "decree" ? undefined : selectedTarget,
          actionText: actionText.trim(),
        }),
      });
      const data = (await res.json()) as PublicGameState & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to resolve the council turn.");
      }

      setGameState(data);
      setActionText("");

      if (data.gameOver !== "continue") {
        playChimeSound(data.gameOver === "win");
        recordCompletedReign(data);
        setShowEpilogue(true);
      } else {
        playChimeSound(true);
        if (voiceNarrationEnabled) {
          void handleSpeak("crisis", `${data.crisisTitle}. ${data.crisisDescription}`);
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setErrorMessage("The council deliberation timed out. Please seal your decree again.");
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : "Could not seal your decree."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  }, [
    actionMode,
    actionText,
    gameState,
    handleSpeak,
    isSubmitting,
    recordCompletedReign,
    selectedTarget,
    stopAudio,
    voiceNarrationEnabled,
  ]);

  const handleSelectTarget = useCallback(
    (id: CouncilorId) => {
      setSelectedTarget(id);
      if (actionMode === "decree") {
        setActionMode("interrogate");
      }
    },
    [actionMode]
  );

  return (
    <div className="min-h-screen bg-[#F6F2E9] dark:bg-[#111113] text-[#141210] dark:text-[#E8DFC8] transition-colors">
      {/* Three-Zone Top Bar */}
      <header className="border-b border-stone-300/90 dark:border-zinc-800 bg-[#FAF7F0]/90 dark:bg-[#141417]/95">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              stopAudio();
              setGameState(null);
              sessionStorage.removeItem(SESSION_STORAGE_KEY);
            }}
            className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#141210] dark:text-[#E8DFC8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            The Iron Council
          </button>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-700 dark:text-zinc-300">
            <button
              type="button"
              onClick={() => setShowHowToPlay(true)}
              className="hover:text-[#141210] dark:hover:text-[#E8DFC8] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              How to Play
            </button>
            <button
              type="button"
              onClick={() => setShowHistory(true)}
              className="hover:text-[#141210] dark:hover:text-[#E8DFC8] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Chronicles ({reignHistory.length})
            </button>
            <button
              type="button"
              onClick={() => {
                if (voiceNarrationEnabled) stopAudio();
                setVoiceNarrationEnabled((v) => !v);
              }}
              aria-pressed={voiceNarrationEnabled}
              className={`hover:text-[#141210] dark:hover:text-[#E8DFC8] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                voiceNarrationEnabled ? "text-[#8B1E1E] dark:text-[#C4923B]" : ""
              }`}
            >
              Voice Narration: {voiceNarrationEnabled ? "On" : "Off"}
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="hover:text-[#141210] dark:hover:text-[#E8DFC8] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {darkMode ? "Warm Parchment" : "Obsidian Night"}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={startNewReign}
              disabled={isInitializing}
              className="px-4 py-2 text-xs font-medium bg-[#8B1E1E] hover:bg-[#701616] disabled:opacity-50 text-[#FAF7F0] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isInitializing ? "Summoning..." : "New Reign"}
            </button>
          </div>
        </div>

        {/* Mobile Secondary Navigation Row (compact, under 15% viewport height) */}
        <div className="flex md:hidden items-center justify-between gap-4 px-4 py-2 border-t border-stone-200/80 dark:border-zinc-800/80 text-xs text-stone-700 dark:text-zinc-300 overflow-x-auto">
          <button
            type="button"
            onClick={() => setShowHowToPlay(true)}
            className="whitespace-nowrap shrink-0"
          >
            How to Play
          </button>
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            className="whitespace-nowrap shrink-0"
          >
            Chronicles ({reignHistory.length})
          </button>
          <button
            type="button"
            onClick={() => setVoiceNarrationEnabled((v) => !v)}
            className="whitespace-nowrap shrink-0"
          >
            Voice: {voiceNarrationEnabled ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="whitespace-nowrap shrink-0"
          >
            {darkMode ? "Parchment" : "Obsidian"}
          </button>
        </div>
      </header>

      {/* Main Content */}
      {!gameState ? (
        <main className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <section className="border border-stone-300/90 dark:border-zinc-800 bg-[#FAF7F0] dark:bg-[#17171A] p-7 sm:p-12 rounded-sm">
            <div className="flex flex-col items-start gap-5 max-w-2xl">
              <div className="text-[#8B1E1E] dark:text-[#C4923B]">
                <IronCrownSigil className="w-12 h-12" />
              </div>
              <div className="text-xs font-mono-tabular text-stone-600 dark:text-zinc-400">
                10-Turn Political Strategy · Power, Secrets &amp; Betrayal
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-balance">
                Rule the Small Council, or Die Beneath It
              </h1>
              <p className="text-base sm:text-lg leading-relaxed text-stone-700 dark:text-zinc-300">
                Four sworn advisors sit at your table. Every crisis forces a trade between gold,
                steel, public devotion, and royal authority—while each councilor quietly weighs
                whether to serve the Crown or replace it.
              </p>

              {errorMessage && (
                <div
                  role="alert"
                  className="w-full text-sm text-[#8B1E1E] dark:text-[#E06C6C] border border-[#8B1E1E]/40 bg-[#8B1E1E]/5 px-4 py-3 rounded-sm"
                >
                  {errorMessage}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={startNewReign}
                  disabled={isInitializing}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium bg-[#8B1E1E] hover:bg-[#701616] disabled:opacity-60 text-[#FAF7F0] rounded-sm transition-colors cursor-pointer"
                >
                  {isInitializing ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <WaxSealIcon className="w-4 h-4" />
                  )}
                  <span>{isInitializing ? "Convening Council..." : "Take the Iron Throne"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowHowToPlay(true)}
                  className="px-5 py-3 text-sm font-medium border border-stone-300 dark:border-zinc-700 hover:bg-stone-200/50 dark:hover:bg-zinc-800 rounded-sm transition-colors cursor-pointer"
                >
                  Read the Rules
                </button>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t border-stone-300/80 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {PREVIEW_COUNCILORS.map((c) => (
                <div
                  key={c.id}
                  className="border border-stone-300/70 dark:border-zinc-800/90 p-4 rounded-sm flex flex-col gap-2.5"
                >
                  <div className="text-[#2C2621] dark:text-[#D5C7A9]">
                    <CouncilorSigil councilorId={c.id} className="w-9 h-9" />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-semibold">{c.name}</h2>
                    <div className="text-xs text-stone-600 dark:text-zinc-400">{c.title}</div>
                  </div>
                  <p className="text-xs leading-relaxed text-stone-700 dark:text-zinc-300">
                    {c.maxim}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </main>
      ) : (
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-[350px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
            <RealmSidebar
              turn={gameState.turn}
              maxTurns={gameState.maxTurns}
              season={gameState.season}
              stats={gameState.stats}
              lastStatDeltas={gameState.lastStatDeltas}
              councilors={gameState.councilors}
              intel={gameState.intel}
              actionMode={actionMode}
              selectedTarget={selectedTarget}
              onSelectTarget={handleSelectTarget}
            />

            <CouncilChamber
              turn={gameState.turn}
              outcomeSummary={gameState.outcomeSummary}
              lastStatDeltas={gameState.lastStatDeltas}
              crisisTitle={gameState.crisisTitle}
              crisisDescription={gameState.crisisDescription}
              councilArguments={gameState.councilArguments}
              councilors={gameState.councilors}
              actionMode={actionMode}
              onChangeMode={setActionMode}
              selectedTarget={selectedTarget}
              onSelectTarget={setSelectedTarget}
              actionText={actionText}
              onChangeActionText={setActionText}
              onSubmitTurn={submitTurn}
              isSubmitting={isSubmitting}
              gameOver={gameState.gameOver}
              voiceNarrationEnabled={voiceNarrationEnabled}
              speakingKey={speakingKey}
              onSpeak={handleSpeak}
              errorMessage={errorMessage}
              onViewEpilogue={() => setShowEpilogue(true)}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}

      {showHistory && (
        <ReignHistoryModal
          records={reignHistory}
          onClear={() => {
            setReignHistory([]);
            try {
              localStorage.removeItem(HISTORY_STORAGE_KEY);
            } catch {
              // Ignore storage errors
            }
          }}
          onClose={() => setShowHistory(false)}
        />
      )}

      {showEpilogue && gameState && gameState.gameOver !== "continue" && (
        <EpilogueModal
          gameOver={gameState.gameOver}
          turn={gameState.turn}
          epilogue={gameState.epilogue || "Your reign has ended."}
          stats={gameState.stats}
          councilors={gameState.councilors}
          finalBetrayalMeters={gameState.finalBetrayalMeters}
          traitorRevealed={gameState.traitorRevealed}
          onNewReign={startNewReign}
          onClose={() => setShowEpilogue(false)}
        />
      )}
    </div>
  );
}
