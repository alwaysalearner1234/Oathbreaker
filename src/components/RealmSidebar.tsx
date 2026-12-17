import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type {
  ActionMode,
  CouncilorId,
  CouncilorProfile,
  RealmStats,
  Season,
  SecretIntelEntry,
} from "../types/game";
import { CouncilorSigil } from "./Sigils";

interface RealmSidebarProps {
  turn: number;
  maxTurns: number;
  season: Season;
  stats: RealmStats;
  lastStatDeltas: RealmStats;
  councilors: CouncilorProfile[];
  intel: SecretIntelEntry[];
  actionMode: ActionMode;
  selectedTarget: CouncilorId;
  onSelectTarget: (id: CouncilorId) => void;
}

const STAT_META: Array<{ key: keyof RealmStats; label: string }> = [
  { key: "treasury", label: "Treasury" },
  { key: "army", label: "Army" },
  { key: "loyalty", label: "Public Loyalty" },
  { key: "authority", label: "Crown Authority" },
];

export function RealmSidebar({
  turn,
  maxTurns,
  season,
  stats,
  lastStatDeltas,
  councilors,
  intel,
  actionMode,
  selectedTarget,
  onSelectTarget,
}: RealmSidebarProps) {
  const [intelOpen, setIntelOpen] = useState(true);

  return (
    <aside className="flex flex-col gap-6">
      {/* Turn & Realm Bars */}
      <section className="border border-stone-300/90 dark:border-zinc-800 bg-[#FAF7F0] dark:bg-[#17171A] p-5 rounded-sm">
        <div className="flex items-baseline justify-between border-b border-stone-300/70 dark:border-zinc-800 pb-3 mb-4">
          <h2 className="text-sm font-semibold tracking-wide text-[#141210] dark:text-[#E8DFC8]">
            Realm Ledger
          </h2>
          <span className="font-mono-tabular text-xs text-stone-600 dark:text-zinc-400">
            Turn {turn} of {maxTurns} · {season}
          </span>
        </div>

        <div className="flex flex-col gap-4">
          {STAT_META.map(({ key, label }) => {
            const value = stats[key];
            const delta = lastStatDeltas[key];
            const isCritical = value < 30;
            const isLow = value < 45;

            return (
              <div key={key} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium text-[#141210] dark:text-[#E8DFC8]">
                    {label}
                    {isCritical && (
                      <span className="ml-2 text-xs font-normal text-[#8B1E1E] dark:text-[#E06C6C]">
                        · Critical
                      </span>
                    )}
                  </span>
                  <div className="flex items-baseline gap-2 font-mono-tabular text-xs">
                    {delta !== 0 && (
                      <span
                        className={
                          delta > 0
                            ? "text-[#2D6A4F] dark:text-[#6FCF97]"
                            : "text-[#8B1E1E] dark:text-[#E06C6C]"
                        }
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </span>
                    )}
                    <span className="font-semibold text-[#141210] dark:text-[#E8DFC8]">
                      {value}/100
                    </span>
                  </div>
                </div>
                <div
                  className="h-2 w-full bg-stone-200/90 dark:bg-zinc-800 overflow-hidden rounded-xs"
                  role="progressbar"
                  aria-valuenow={value}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${label}: ${value} out of 100`}
                >
                  <div
                    className={`h-full transition-all duration-300 ${
                      isCritical
                        ? "bg-[#8B1E1E] dark:bg-[#B83B3B]"
                        : isLow
                        ? "bg-[#9A6B22] dark:bg-[#C4923B]"
                        : "bg-[#2C2621] dark:bg-[#C8B89A]"
                    }`}
                    style={{ width: `${value}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Small Council Roster */}
      <section className="border border-stone-300/90 dark:border-zinc-800 bg-[#FAF7F0] dark:bg-[#17171A] p-5 rounded-sm">
        <div className="flex items-baseline justify-between border-b border-stone-300/70 dark:border-zinc-800 pb-3 mb-4">
          <h2 className="text-sm font-semibold tracking-wide text-[#141210] dark:text-[#E8DFC8]">
            Small Council
          </h2>
          <span className="text-xs text-stone-600 dark:text-zinc-400">
            {actionMode === "decree" ? "4 Seats" : "Click to Target"}
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {councilors.map((c) => {
            const isNeutralized = c.status === "Neutralized";
            const isSelected = actionMode !== "decree" && selectedTarget === c.id;
            const statusColor =
              c.status === "Plotting"
                ? "text-[#8B1E1E] dark:text-[#E06C6C]"
                : c.status === "Loyal"
                ? "text-[#2D6A4F] dark:text-[#6FCF97]"
                : c.status === "Neutralized"
                ? "text-stone-500 dark:text-zinc-500 line-through"
                : "text-stone-600 dark:text-zinc-400";

            return (
              <button
                key={c.id}
                type="button"
                disabled={isNeutralized}
                onClick={() => onSelectTarget(c.id)}
                className={`w-full text-left p-3 rounded-sm border transition-colors flex items-start gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B1E1E] ${
                  isNeutralized
                    ? "opacity-55 cursor-not-allowed border-stone-200 dark:border-zinc-800/70 bg-stone-100/50 dark:bg-zinc-900/40"
                    : isSelected
                    ? "border-[#8B1E1E] dark:border-[#C4923B] bg-[#F1EADF] dark:bg-[#212024]"
                    : "border-stone-200/90 dark:border-zinc-800 hover:border-stone-400 dark:hover:border-zinc-600 bg-transparent"
                }`}
              >
                <div className="shrink-0 mt-0.5 text-[#2C2621] dark:text-[#D5C7A9]">
                  <CouncilorSigil councilorId={c.id} className="w-9 h-9" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-[#141210] dark:text-[#E8DFC8] truncate">
                      {c.name}
                    </span>
                    <span className={`text-xs shrink-0 font-medium ${statusColor}`}>
                      {c.status}
                    </span>
                  </div>
                  <div className="text-xs text-stone-600 dark:text-zinc-400 mt-0.5">
                    {c.title} · {c.house}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Secret Intel Drawer */}
      <section className="border border-stone-300/90 dark:border-zinc-800 bg-[#FAF7F0] dark:bg-[#17171A] p-5 rounded-sm">
        <button
          type="button"
          onClick={() => setIntelOpen((prev) => !prev)}
          aria-expanded={intelOpen}
          className="w-full flex items-center justify-between text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B1E1E]"
        >
          <span className="font-display text-sm font-semibold tracking-wide text-[#141210] dark:text-[#E8DFC8]">
            Secret Intel
          </span>
          <span className="flex items-center gap-2 text-xs text-stone-600 dark:text-zinc-400 font-mono-tabular">
            <span>{intel.length} {intel.length === 1 ? "clue" : "clues"}</span>
            {intelOpen ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {intelOpen && (
          <div className="mt-4 pt-3 border-t border-stone-300/70 dark:border-zinc-800">
            {intel.length === 0 ? (
              <p className="text-sm text-stone-600 dark:text-zinc-400 italic leading-relaxed">
                No plots uncovered yet. Interrogate councilors or strike secret deals to expose hidden agendas.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {intel.map((entry) => (
                  <li
                    key={entry.id}
                    className="pb-3 last:pb-0 border-b last:border-b-0 border-stone-200/80 dark:border-zinc-800/80"
                  >
                    <div className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400 mb-1">
                      Turn {entry.turn} · {entry.season}
                    </div>
                    <p className="text-sm text-[#141210] dark:text-[#E8DFC8] leading-relaxed">
                      {entry.clue}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </aside>
  );
}
