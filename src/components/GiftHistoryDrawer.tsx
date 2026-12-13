import React from 'react';
import { GiftHistoryEntry, formatInr } from '../types/council';
import { X, Trash2, ArrowUpRight, History } from 'lucide-react';

interface GiftHistoryDrawerProps {
  open: boolean;
  entries: GiftHistoryEntry[];
  onClose: () => void;
  onSelectEntry: (entry: GiftHistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClickFeedback: () => void;
}

export const GiftHistoryDrawer: React.FC<GiftHistoryDrawerProps> = ({
  open,
  entries,
  onClose,
  onSelectEntry,
  onDeleteEntry,
  onClickFeedback,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Saved Gift History"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#FFD700]/25 bg-[#101A17] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-[#FFD700]" />
            <h2 className="font-['Fraunces'] text-xl font-bold text-[#FFFDF5]">
              Saved Gift History
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              onClickFeedback();
              onClose();
            }}
            className="rounded-lg p-2 text-[#FFFDF5]/70 hover:bg-white/10 hover:text-[#FFFDF5] focus-visible:outline-2 focus-visible:outline-[#FFD700]"
            aria-label="Close saved gift history"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {entries.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#14231E]/60 p-8 text-center">
              <p className="font-['Fraunces'] text-lg font-semibold text-[#FFFDF5]">
                No Saved Councils Yet
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#FFFDF5]/70">
                Complete a gift journey through Santa’s final decision and it will automatically be
                saved here on your device.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-white/12 bg-[#14231E]/85 p-4 transition-colors hover:border-[#FFD700]/45"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#FFD700]">
                        For {entry.recipient.name} ({entry.recipient.relationship}) ·{' '}
                        {entry.recipient.occasion}
                      </p>
                      <h3 className="mt-1 font-['Fraunces'] text-base font-bold text-[#FFFDF5]">
                        {entry.decision.winningGiftName}
                      </h3>
                      <p className="mt-1 text-xs text-[#FFFDF5]/70">
                        <span className="font-tabular font-semibold text-[#34D399]">
                          {formatInr(entry.decision.estimatedPriceInr)}
                        </span>{' '}
                        · Picked by{' '}
                        <span className="capitalize">{entry.decision.winningElf}</span> ·{' '}
                        {entry.mode === 'demo' ? 'Demo Mode' : 'Live AI'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClickFeedback();
                        onDeleteEntry(entry.id);
                      }}
                      className="rounded-lg p-1.5 text-[#FFFDF5]/50 hover:bg-white/10 hover:text-[#FCA5A5]"
                      aria-label={`Delete saved gift for ${entry.recipient.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClickFeedback();
                      onSelectEntry(entry);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFD700] hover:underline"
                  >
                    <span>Open Full Council & Verdict</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
