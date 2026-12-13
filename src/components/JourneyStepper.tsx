import React from 'react';
import { AppStage } from '../types/council';
import { Volume2, VolumeX } from 'lucide-react';

interface JourneyStepperProps {
  currentStage: AppStage;
  hasGifts: boolean;
  hasDebate: boolean;
  hasDecision: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onJumpStage: (stage: AppStage) => void;
}

const STEPS: { id: AppStage; label: string }[] = [
  { id: 'form', label: '1. Letter to Santa' },
  { id: 'gifts', label: '2. Elf Proposals' },
  { id: 'debate', label: '3. Elf Debate' },
  { id: 'decision', label: '4. Santa’s Verdict' },
];

export const JourneyStepper: React.FC<JourneyStepperProps> = ({
  currentStage,
  hasGifts,
  hasDebate,
  hasDecision,
  soundEnabled,
  onToggleSound,
  onJumpStage,
}) => {
  const canJump = (stage: AppStage) => {
    if (stage === 'form') return true;
    if (stage === 'gifts') return hasGifts;
    if (stage === 'debate') return hasDebate;
    if (stage === 'decision') return hasDecision;
    return false;
  };

  return (
    <div className="border-b border-white/10 bg-[#0D1613]/90">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {currentStage !== 'landing' ? (
          <nav aria-label="Gift journey progress" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {STEPS.map((step) => {
              const active = currentStage === step.id;
              const unlocked = canJump(step.id);
              return (
                <button
                  key={step.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onJumpStage(step.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFD700] ${
                    active
                      ? 'bg-[#8B0000] text-[#FFFDF5] ring-1 ring-[#FFD700]/60'
                      : unlocked
                        ? 'text-[#FFFDF5]/80 hover:bg-white/10 hover:text-[#FFD700]'
                        : 'cursor-not-allowed text-[#FFFDF5]/30'
                  }`}
                >
                  {step.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <p className="text-xs text-[#FFFDF5]/70">
            Workshop Ambiance · Sound effects are off by default
          </p>
        )}

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          className={`btn-festive inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FFD700] ${
            soundEnabled
              ? 'border-[#FFD700]/60 bg-[#FFD700]/15 text-[#FFD700]'
              : 'border-white/15 bg-white/5 text-[#FFFDF5]/75 hover:text-[#FFFDF5]'
          }`}
        >
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          <span>{soundEnabled ? 'Jingle Bells: On' : 'Jingle Bells: Off'}</span>
        </button>
      </div>
    </div>
  );
};
