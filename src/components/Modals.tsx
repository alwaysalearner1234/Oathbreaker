import { X } from "lucide-react";
import type {
  BetrayalMeters,
  CouncilorId,
  CouncilorProfile,
  GameOverState,
  RealmStats,
  ReignRecord,
} from "../types/game";
import { CouncilorSigil, IronCrownSigil, WaxSealIcon } from "./Sigils";

export function HowToPlayModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
    >
      <div className="w-full max-w-xl border border-stone-400 dark:border-zinc-700 bg-[#FAF7F0] dark:bg-[#17171A] text-[#141210] dark:text-[#E8DFC8] p-6 sm:p-7 rounded-sm max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-stone-300 dark:border-zinc-800 pb-3 mb-4">
          <h2 id="how-to-play-title" className="font-display text-xl font-semibold">
            How to Rule the Iron Council
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close How to Play"
            className="p-1.5 text-stone-600 dark:text-zinc-400 hover:text-[#141210] dark:hover:text-[#E8DFC8]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-4 text-[15px] leading-relaxed">
          <p>
            You sit upon the Iron Throne for a pivotal 10-turn reign. Each turn brings a crisis
            before the Small Council. Three of your four advisors will debate opposing courses,
            often hiding self-interest or treason behind royal counsel.
          </p>

          <div>
            <h3 className="font-display text-sm font-semibold mb-1.5">
              Victory &amp; Collapse
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-sm text-stone-700 dark:text-zinc-300">
              <li>
                <strong>Survive 10 Turns</strong> with Treasury, Army, Public Loyalty, and Crown
                Authority all above zero, or <strong>expose and arrest the true traitor</strong>.
              </li>
              <li>
                If any of the four Realm Bars drops to <strong>0</strong>, the kingdom collapses.
              </li>
              <li>
                Every councilor has a hidden <strong>Betrayal Meter</strong>. If neglected or
                cornered until it reaches 100, they launch a coup.
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold mb-1.5">
              Council Archetypes
            </h3>
            <ul className="space-y-1.5 text-sm text-stone-700 dark:text-zinc-300">
              <li>
                <strong>Master of Whisperers:</strong> Values secrets and leverage. Grows hostile
                if excluded from intelligence.
              </li>
              <li>
                <strong>Master of Coin:</strong> Values gold and solvency. Plots if Treasury falls
                below 30.
              </li>
              <li>
                <strong>Master of War:</strong> Values steel and fear. Turns treacherous if Army
                drops below 30 or you show weakness.
              </li>
              <li>
                <strong>Voice of the Faith:</strong> Values church authority and public order.
                Plots if Public Loyalty falls or you rule by pure cruelty.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium bg-[#8B1E1E] text-[#FAF7F0] hover:bg-[#701616] rounded-sm transition-colors"
          >
            Return to Chamber
          </button>
        </div>
      </div>
    </div>
  );
}

export function ReignHistoryModal({
  records,
  onClear,
  onClose,
}: {
  records: ReignRecord[];
  onClear: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reign-history-title"
    >
      <div className="w-full max-w-2xl border border-stone-400 dark:border-zinc-700 bg-[#FAF7F0] dark:bg-[#17171A] text-[#141210] dark:text-[#E8DFC8] p-6 sm:p-7 rounded-sm max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-stone-300 dark:border-zinc-800 pb-3 mb-4">
          <h2 id="reign-history-title" className="font-display text-xl font-semibold">
            Royal Chronicles
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Royal Chronicles"
            className="p-1.5 text-stone-600 dark:text-zinc-400 hover:text-[#141210] dark:hover:text-[#E8DFC8]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {records.length === 0 ? (
          <p className="text-sm text-stone-600 dark:text-zinc-400 py-6 text-center">
            No reigns have concluded yet. Complete a reign to record it in the Royal Chronicles.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="border border-stone-300/80 dark:border-zinc-800 p-4 rounded-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                  <span className="font-display text-base font-semibold">
                    {rec.outcome === "win"
                      ? "Triumphant Reign"
                      : rec.outcome === "coup"
                      ? "Overthrown by Coup"
                      : "Kingdom Collapsed"}
                  </span>
                  <span className="font-mono-tabular text-xs text-stone-500 dark:text-zinc-400">
                    {rec.turnsSurvived} turns · {new Date(rec.completedAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed mb-2">
                  {rec.epilogue}
                </p>
                <div className="font-mono-tabular text-xs text-stone-600 dark:text-zinc-400">
                  Treasury {rec.finalStats.treasury} · Army {rec.finalStats.army} · Loyalty{" "}
                  {rec.finalStats.loyalty} · Authority {rec.finalStats.authority}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          {records.length > 0 ? (
            <button
              type="button"
              onClick={onClear}
              className="text-xs text-stone-500 hover:text-[#8B1E1E] dark:text-zinc-400 dark:hover:text-[#E06C6C]"
            >
              Clear Chronicles
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium bg-[#2C2621] dark:bg-[#E8DFC8] text-[#FAF7F0] dark:text-[#141210] rounded-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function EpilogueModal({
  gameOver,
  turn,
  epilogue,
  stats,
  councilors,
  finalBetrayalMeters,
  traitorRevealed,
  onNewReign,
  onClose,
}: {
  gameOver: Exclude<GameOverState, "continue">;
  turn: number;
  epilogue: string;
  stats: RealmStats;
  councilors: CouncilorProfile[];
  finalBetrayalMeters?: BetrayalMeters;
  traitorRevealed?: CouncilorId | null;
  onNewReign: () => void;
  onClose: () => void;
}) {
  const heading =
    gameOver === "win"
      ? "The Iron Throne Endures"
      : gameOver === "coup"
      ? "Betrayed in the Red Keep"
      : "The Kingdom Lies in Ashes";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="epilogue-title"
    >
      <div className="w-full max-w-2xl border border-stone-400 dark:border-zinc-700 bg-[#FAF7F0] dark:bg-[#17171A] text-[#141210] dark:text-[#E8DFC8] p-6 sm:p-8 rounded-sm max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-stone-300 dark:border-zinc-800 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="text-[#8B1E1E] dark:text-[#C4923B]">
              {gameOver === "win" ? (
                <IronCrownSigil className="w-9 h-9" />
              ) : (
                <WaxSealIcon className="w-9 h-9" />
              )}
            </div>
            <div>
              <div className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                Reign Concluded · Turn {turn}
              </div>
              <h2 id="epilogue-title" className="font-display text-2xl font-semibold">
                {heading}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Inspect Board"
            className="p-1.5 text-stone-600 dark:text-zinc-400 hover:text-[#141210] dark:hover:text-[#E8DFC8]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-base leading-relaxed mb-6">{epilogue}</p>

        {/* Final Realm Standing */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {(
            [
              ["Treasury", stats.treasury],
              ["Army", stats.army],
              ["Loyalty", stats.loyalty],
              ["Authority", stats.authority],
            ] as const
          ).map(([label, val]) => (
            <div
              key={label}
              className="border border-stone-300/80 dark:border-zinc-800 p-3 rounded-sm"
            >
              <div className="text-xs text-stone-500 dark:text-zinc-400">{label}</div>
              <div className="font-mono-tabular text-lg font-semibold mt-0.5">{val}/100</div>
            </div>
          ))}
        </div>

        {/* Hidden Betrayal Reveal */}
        {finalBetrayalMeters && (
          <div className="border-t border-stone-300 dark:border-zinc-800 pt-4 mb-6">
            <h3 className="font-display text-sm font-semibold mb-3">
              Unsealed Betrayal Ledger
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {councilors.map((c) => {
                const meter = finalBetrayalMeters[c.id];
                const isTraitor = traitorRevealed === c.id;
                return (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between gap-3 p-3 border rounded-sm ${
                      isTraitor
                        ? "border-[#8B1E1E] dark:border-[#E06C6C]"
                        : "border-stone-300/70 dark:border-zinc-800"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CouncilorSigil councilorId={c.id} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{c.name}</div>
                        <div className="text-xs text-stone-500 dark:text-zinc-400">
                          {isTraitor ? "Chief Conspirator" : c.status}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-sm font-semibold shrink-0">
                      {meter}/100
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium border border-stone-300 dark:border-zinc-700 rounded-sm hover:bg-stone-200/50 dark:hover:bg-zinc-800 transition-colors"
          >
            Inspect Chamber
          </button>
          <button
            type="button"
            onClick={onNewReign}
            className="px-5 py-2 text-sm font-medium bg-[#8B1E1E] hover:bg-[#701616] text-[#FAF7F0] rounded-sm transition-colors"
          >
            Begin New Reign
          </button>
        </div>
      </div>
    </div>
  );
}
