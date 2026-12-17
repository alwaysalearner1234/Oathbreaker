import { Volume2, Loader2 } from "lucide-react";
import type {
  ActionMode,
  CouncilArgument,
  CouncilorId,
  CouncilorProfile,
  GameOverState,
  RealmStats,
} from "../types/game";
import { CouncilorSigil, WaxSealIcon } from "./Sigils";

interface CouncilChamberProps {
  turn: number;
  outcomeSummary: string;
  lastStatDeltas: RealmStats;
  crisisTitle: string;
  crisisDescription: string;
  councilArguments: CouncilArgument[];
  councilors: CouncilorProfile[];
  actionMode: ActionMode;
  onChangeMode: (mode: ActionMode) => void;
  selectedTarget: CouncilorId;
  onSelectTarget: (id: CouncilorId) => void;
  actionText: string;
  onChangeActionText: (text: string) => void;
  onSubmitTurn: () => void;
  isSubmitting: boolean;
  gameOver: GameOverState;
  voiceNarrationEnabled: boolean;
  speakingKey: string | null;
  onSpeak: (key: string, text: string, councilorId?: CouncilorId) => void;
  errorMessage: string | null;
  onViewEpilogue: () => void;
}

const MODE_TABS: Array<{ id: ActionMode; label: string; hint: string }> = [
  {
    id: "decree",
    label: "Issue Decree",
    hint: "Command the realm publicly before all four councilors.",
  },
  {
    id: "interrogate",
    label: "Interrogate Councilor",
    hint: "Press a specific councilor for truth or hidden loyalties.",
  },
  {
    id: "secret_deal",
    label: "Strike Secret Deal",
    hint: "Offer private gold, favors, or leverage behind closed doors.",
  },
  {
    id: "accuse",
    label: "Accuse of Treason",
    hint: "Demand immediate arrest. False accusations severely damage Crown Authority.",
  },
];

const QUICK_PROMPTS: Record<ActionMode, string[]> = {
  decree: [
    "Raise emergency taxes on noble houses to reinforce the garrison.",
    "Open the royal granaries to feed the capital and appease the Faith.",
    "Dispatch royal envoys to negotiate peace while keeping swords drawn.",
  ],
  interrogate: [
    "Where were your agents last night when the raven arrived?",
    "Account for the missing gold from the harbor customs ledgers.",
    "Swear before the council whether you have spoken with rival lords.",
  ],
  secret_deal: [
    "Back my decree today and I will grant your house exclusive trade rights.",
    "Bring me proof of who is plotting against the Crown, and name your price.",
    "Quietly shift your loyalists behind my plan and I will shield your seat.",
  ],
  accuse: [
    "Seize them for treason! Their secret correspondence with our enemies ends now.",
    "Strip them of their chain of office and lock them in the black cells.",
    "Call the Kingsguard to arrest them before the council adjourns.",
  ],
};

export function CouncilChamber({
  turn,
  outcomeSummary,
  lastStatDeltas,
  crisisTitle,
  crisisDescription,
  councilArguments,
  councilors,
  actionMode,
  onChangeMode,
  selectedTarget,
  onSelectTarget,
  actionText,
  onChangeActionText,
  onSubmitTurn,
  isSubmitting,
  gameOver,
  voiceNarrationEnabled,
  speakingKey,
  onSpeak,
  errorMessage,
  onViewEpilogue,
}: CouncilChamberProps) {
  const activeModeMeta = MODE_TABS.find((t) => t.id === actionMode)!;
  const activeCouncilors = councilors.filter((c) => c.status !== "Neutralized");

  const formattedDeltas = [
    { label: "Treasury", val: lastStatDeltas.treasury },
    { label: "Army", val: lastStatDeltas.army },
    { label: "Loyalty", val: lastStatDeltas.loyalty },
    { label: "Authority", val: lastStatDeltas.authority },
  ].filter((d) => d.val !== 0);

  return (
    <main className="flex flex-col gap-6 min-w-0">
      {/* Previous Resolution Dispatch */}
      {outcomeSummary && (
        <section className="border border-stone-300/80 dark:border-zinc-800 bg-[#F2ECE0] dark:bg-[#151518] px-5 py-4 rounded-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
            <span className="text-xs font-medium tracking-wide text-stone-600 dark:text-zinc-400">
              {turn === 1 ? "Opening Dispatch" : "Outcome of Your Last Move"}
            </span>
            {formattedDeltas.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 font-mono-tabular text-xs">
                {formattedDeltas.map((d) => (
                  <span
                    key={d.label}
                    className={
                      d.val > 0
                        ? "text-[#2D6A4F] dark:text-[#6FCF97]"
                        : "text-[#8B1E1E] dark:text-[#E06C6C]"
                    }
                  >
                    {d.label} {d.val > 0 ? `+${d.val}` : d.val}
                  </span>
                ))}
              </div>
            )}
          </div>
          <p className="text-[15px] leading-relaxed text-[#141210] dark:text-[#E8DFC8]">
            {outcomeSummary}
          </p>
        </section>
      )}

      {/* The Crisis Banner (Focal Anchor) */}
      <section className="border border-stone-400/70 dark:border-zinc-700 bg-[#FCF9F2] dark:bg-[#19191D] p-6 sm:p-7 rounded-sm">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <div className="text-xs font-mono-tabular text-[#8B1E1E] dark:text-[#D9825B] mb-1">
              Matter Before the Crown · Turn {turn}
            </div>
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold leading-tight text-[#141210] dark:text-[#E8DFC8] text-balance">
              {crisisTitle}
            </h1>
          </div>
          <button
            type="button"
            onClick={() =>
              onSpeak("crisis", `${crisisTitle}. ${crisisDescription}`)
            }
            disabled={speakingKey !== null}
            title="Listen to the Royal Herald"
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-stone-300 dark:border-zinc-700 rounded-sm text-stone-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {speakingKey === "crisis" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{speakingKey === "crisis" ? "Speaking" : "Listen"}</span>
          </button>
        </div>
        <p className="text-base leading-relaxed text-[#25211D] dark:text-[#DDD4BE] max-w-[72ch]">
          {crisisDescription}
        </p>
      </section>

      {/* Council Debate Feed */}
      <section aria-label="Council Debate">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-display text-base font-semibold text-[#141210] dark:text-[#E8DFC8]">
            Voices of the Small Council
          </h2>
          {voiceNarrationEnabled && (
            <span className="text-xs text-stone-600 dark:text-zinc-400">
              Voice narration enabled
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4">
          {councilArguments.map((arg) => (
            <article
              key={arg.councilor_id}
              className="border border-stone-300/90 dark:border-zinc-800 bg-[#FAF7F0] dark:bg-[#17171A] p-5 rounded-sm"
            >
              <div className="flex items-start justify-between gap-4 mb-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="shrink-0 text-[#2C2621] dark:text-[#D5C7A9]">
                    <CouncilorSigil councilorId={arg.councilor_id} className="w-9 h-9" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-semibold text-[#141210] dark:text-[#E8DFC8] truncate">
                      {arg.councilor_name}
                    </h3>
                    <div className="text-xs text-stone-600 dark:text-zinc-400">
                      {arg.title}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSpeak(arg.councilor_id, arg.statement, arg.councilor_id)
                  }
                  disabled={speakingKey !== null}
                  aria-label={`Listen to ${arg.councilor_name}`}
                  className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border border-stone-300/80 dark:border-zinc-700 rounded-sm text-stone-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {speakingKey === arg.councilor_id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{speakingKey === arg.councilor_id ? "Speaking" : "Listen"}</span>
                </button>
              </div>
              <p className="text-[15px] leading-relaxed text-[#221F1B] dark:text-[#E2D9C5]">
                “{arg.statement}”
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Player Action Bar or Reign Concluded Notice */}
      {gameOver !== "continue" ? (
        <section className="border border-[#8B1E1E]/60 dark:border-[#C4923B]/60 bg-[#F7EFE4] dark:bg-[#1E1C1A] p-6 rounded-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#141210] dark:text-[#E8DFC8]">
              {gameOver === "win"
                ? "The Iron Throne Is Secured"
                : gameOver === "coup"
                ? "Treason in the Chamber"
                : "The Realm Has Fallen"}
            </h2>
            <p className="text-sm text-stone-700 dark:text-zinc-300 mt-1">
              Your reign has reached its final chronicle. Review the council’s hidden betrayal ledger.
            </p>
          </div>
          <button
            type="button"
            onClick={onViewEpilogue}
            className="px-5 py-2.5 text-sm font-medium bg-[#8B1E1E] text-[#FAF7F0] hover:bg-[#701616] rounded-sm transition-colors whitespace-nowrap shrink-0"
          >
            Read Royal Epilogue
          </button>
        </section>
      ) : (
        <section className="border border-stone-300/90 dark:border-zinc-800 bg-[#FAF7F0] dark:bg-[#17171A] p-5 sm:p-6 rounded-sm">
          {/* Quick-action mode tabs */}
          <div
            className="flex flex-wrap gap-1.5 p-1 bg-stone-200/70 dark:bg-zinc-900 rounded-sm mb-4"
            role="tablist"
            aria-label="Action Mode"
          >
            {MODE_TABS.map((tab) => {
              const active = actionMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeMode(tab.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#FCF9F2] dark:bg-[#232329] text-[#141210] dark:text-[#E8DFC8] shadow-xs"
                      : "text-stone-600 dark:text-zinc-400 hover:text-[#141210] dark:hover:text-[#E8DFC8]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs text-stone-600 dark:text-zinc-400 mb-3">
            {activeModeMeta.hint}
          </p>

          {/* Target Councilor Selector when mode != decree */}
          {actionMode !== "decree" && (
            <div className="mb-4">
              <label
                htmlFor="target-councilor"
                className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-1.5"
              >
                Target Councilor
              </label>
              <div className="flex flex-wrap gap-2" id="target-councilor">
                {activeCouncilors.map((c) => {
                  const selected = selectedTarget === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectTarget(c.id)}
                      className={`px-3 py-1.5 text-xs font-medium border rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                        selected
                          ? "border-[#8B1E1E] dark:border-[#C4923B] bg-[#8B1E1E]/10 dark:bg-[#C4923B]/15 text-[#141210] dark:text-[#E8DFC8]"
                          : "border-stone-300 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:border-stone-500"
                      }`}
                    >
                      {c.name} ({c.title.replace("Master of ", "").replace("Voice of the ", "")})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Free-text command input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitTurn();
            }}
            className="flex flex-col gap-3"
          >
            <label htmlFor="royal-command" className="sr-only">
              Write your diplomatic move, decree, or question
            </label>
            <textarea
              id="royal-command"
              rows={3}
              maxLength={600}
              value={actionText}
              onChange={(e) => onChangeActionText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && actionText.trim() && !isSubmitting) {
                  e.preventDefault();
                  onSubmitTurn();
                }
              }}
              disabled={isSubmitting}
              placeholder={
                actionMode === "decree"
                  ? "Write your royal decree, bluff, or strategic order..."
                  : actionMode === "interrogate"
                  ? "Ask a sharp question to expose contradictions or test their loyalty..."
                  : actionMode === "secret_deal"
                  ? "Propose a covert bargain, bribe, or alliance..."
                  : "State your formal charge of treason before the council..."
              }
              className="w-full p-3.5 text-[15px] leading-relaxed bg-[#FCF9F2] dark:bg-[#121215] border border-stone-300 dark:border-zinc-700 rounded-sm text-[#141210] dark:text-[#E8DFC8] placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[#8B1E1E] dark:focus:border-[#C4923B] resize-y"
            />

            {/* Quick Diplomatic Templates */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-stone-600 dark:text-zinc-400">
                Suggested moves:
              </span>
              {QUICK_PROMPTS[actionMode].map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onChangeActionText(prompt)}
                  className="text-xs text-left px-2.5 py-1.5 border border-stone-300/80 dark:border-zinc-700 rounded-sm text-stone-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800 transition-colors max-w-[260px] truncate cursor-pointer"
                  title={prompt}
                >
                  {prompt}
                </button>
              ))}
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="text-sm text-[#8B1E1E] dark:text-[#E06C6C] border border-[#8B1E1E]/40 bg-[#8B1E1E]/5 px-3.5 py-2.5 rounded-sm"
              >
                {errorMessage}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-1 border-t border-stone-200/90 dark:border-zinc-800">
              <div className="flex items-center gap-3 text-xs text-stone-600 dark:text-zinc-400">
                <span className="font-mono-tabular">
                  {actionText.length}/600 characters
                </span>
                <span aria-hidden="true">·</span>
                <span>Ctrl/Cmd + Enter to seal</span>
              </div>
              <button
                type="submit"
                disabled={isSubmitting || !actionText.trim()}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-5 py-2 text-sm font-medium bg-[#8B1E1E] hover:bg-[#701616] disabled:bg-stone-400 dark:disabled:bg-zinc-700 disabled:text-[#FAF7F0]/80 text-[#FAF7F0] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B1E1E]"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <WaxSealIcon className="w-4 h-4" />
                )}
                <span>{isSubmitting ? "The Council Deliberates..." : "Seal with the Crown"}</span>
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  );
}
