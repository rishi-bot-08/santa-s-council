import React, { useState } from 'react';
import {
  CouncilResponseMeta,
  ElfId,
  RecipientProfile,
  SantaDecisionResult,
  formatInr,
} from '../types/council';
import {
  AnimatedGiftBox,
  ElfIllustration,
  SantaIllustration,
} from './FestiveIllustrations';
import { CelebratoryConfetti } from './AtmosphereLayer';
import {
  Crown,
  Gift,
  Info,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';

interface SantaDecisionProps {
  profile: RecipientProfile;
  decision: SantaDecisionResult;
  meta: CouncilResponseMeta | null;
  onShareResult: () => void;
  onStartAgain: () => void;
  onSantaFanfare: () => void;
  onClickFeedback: () => void;
}

export const SantaDecision: React.FC<SantaDecisionProps> = ({
  profile,
  decision,
  meta,
  onShareResult,
  onStartAgain,
  onSantaFanfare,
  onClickFeedback,
}) => {
  const [giftOpened, setGiftOpened] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  const handleOpenGift = () => {
    setGiftOpened(true);
    setConfettiKey((k) => k + 1);
    onSantaFanfare();
  };

  const orderedElves: ElfId[] = ['oliver', 'bella', 'zippy'];
  const winnerLabel =
    decision.winningElf === 'oliver'
      ? 'Oliver, The Practical Elf'
      : decision.winningElf === 'bella'
        ? 'Bella, The Sentimental Elf'
        : 'Zippy, The Chaotic Elf';

  const rubricItems = [
    { label: 'Practical Usefulness', score: decision.evaluationScores.practical },
    { label: 'Emotional Value', score: decision.evaluationScores.emotional },
    { label: 'Creativity & Surprise', score: decision.evaluationScores.creativity },
    { label: 'Interest Alignment', score: decision.evaluationScores.interestAlignment },
    { label: 'Budget Compatibility', score: decision.evaluationScores.budgetFit },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <CelebratoryConfetti key={confettiKey} active={giftOpened} />

      {/* Throne Room Hero Stage */}
      <div className="relative overflow-hidden rounded-3xl border border-[#FFD700]/40 bg-[#101A17] shadow-2xl">
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#4A0606]/70 via-[#101A17]/80 to-[#101A17]"
          aria-hidden="true"
        >
          <img
            src="/src/assets/images/santa_throne_hall_1797150658259.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full scale-[1.04] object-cover opacity-40"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#101A17]/65 via-[#101A17]/75 to-[#101A17]" />
        </div>

        <div className="relative z-10 flex flex-col items-center px-5 py-10 text-center sm:px-10 sm:py-12">
          <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-[#FFD700]">
            <Crown className="h-4 w-4" />
            <span>STEP 4 · THE GOLDEN SEAL</span>
          </p>

          <h1 className="mt-2 font-['Fraunces'] text-3xl font-bold text-[#FFFDF5] sm:text-5xl">
            🎅 SANTA HAS MADE HIS DECISION!
          </h1>

          {meta?.mode === 'demo' && (
            <div
              role="note"
              className="mt-4 flex items-center gap-2 rounded-xl border border-[#FFD700]/35 bg-[#101A17]/85 px-4 py-2 text-xs text-[#FFFDF5]/85"
            >
              <Info className="h-4 w-4 shrink-0 text-[#FFD700]" />
              <span>
                <strong>Demo Mode:</strong> Sample reasoned verdict generated locally.
              </span>
            </div>
          )}

          <div className="mt-6 flex flex-col items-center gap-6 md:flex-row md:gap-12">
            <div className="animate-gentle-bob">
              <SantaIllustration waving={giftOpened} className="h-44 w-44 sm:h-52 sm:w-52" />
            </div>

            {/* Interactive Gift Reveal Box */}
            <div className="flex flex-col items-center">
              <AnimatedGiftBox opened={giftOpened} className="h-36 w-36 sm:h-40 sm:w-40" />

              {!giftOpened ? (
                <button
                  type="button"
                  onClick={handleOpenGift}
                  className="btn-festive mt-4 inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#8B0000] to-[#B21818] px-8 py-4 text-base font-bold text-[#FFFDF5] shadow-[0_0_36px_rgba(255,215,0,0.45)] ring-2 ring-[#FFD700] hover:shadow-[0_0_52px_rgba(255,215,0,0.65)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD700]"
                >
                  <Gift className="h-5 w-5 text-[#FFD700]" />
                  <span>Unwrap Santa’s Winning Gift!</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setConfettiKey((k) => k + 1);
                    onSantaFanfare();
                  }}
                  className="btn-festive mt-3 inline-flex items-center gap-2 rounded-xl border border-[#FFD700]/40 bg-[#FFD700]/15 px-4 py-2 text-xs font-semibold text-[#FFD700] hover:bg-[#FFD700]/25 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Replay Celebration</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* UNLOCKED WINNING GIFT DETAILS */}
      {giftOpened && (
        <div className="animate-gift-reveal mt-8 space-y-8">
          {/* Winning Gift Card + Santa's Rubric */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-[#FFD700]/45 bg-gradient-to-br from-[#0B3D2E]/90 via-[#13221D] to-[#4A0606]/75 p-6 shadow-2xl sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#FFD700]">
                    CROWNED WINNER FOR {profile.name.toUpperCase()}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#FFFDF5]/80">
                    Proposed by <strong className="text-[#FFFDF5]">{winnerLabel}</strong>
                  </p>
                </div>
                <span className="font-tabular rounded-xl border border-[#FFD700]/50 bg-[#101A17]/80 px-4 py-2 text-2xl font-bold text-[#FFD700]">
                  {formatInr(decision.estimatedPriceInr)}
                </span>
              </div>

              <h2 className="mt-5 font-['Fraunces'] text-3xl font-bold text-[#FFFDF5] sm:text-4xl">
                {decision.winningGiftName}
              </h2>

              <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#FFFDF5]/90">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#FFD700]">
                    Why Santa Chose This Gift
                  </h3>
                  <p className="mt-1">{decision.whySantaChose}</p>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#FFD700]">
                    Why It Suits {profile.name}
                  </h3>
                  <p className="mt-1">{decision.whyItSuitsRecipient}</p>
                </div>
              </div>

              <blockquote className="mt-6 rounded-2xl border border-[#FFD700]/30 bg-[#101A17]/85 p-5 font-['Fraunces'] text-base italic leading-relaxed text-[#FFFDF5]">
                “{decision.heartfeltMessage}”
                <footer className="mt-2 font-['Plus_Jakarta_Sans'] text-xs font-semibold not-italic text-[#FFD700]">
                  — Santa Claus, North Pole Workshop
                </footer>
              </blockquote>
            </div>

            {/* Santa's 5-Pillar Evaluation */}
            <div className="flex flex-col justify-between rounded-3xl border border-white/15 bg-[#12201B]/95 p-6 shadow-xl sm:p-8 lg:col-span-5">
              <div>
                <h3 className="font-['Fraunces'] text-2xl font-bold text-[#FFFDF5]">
                  Santa’s Council Evaluation
                </h3>
                <p className="mt-1 text-xs text-[#FFFDF5]/70">
                  Weighed across all five workshop criteria.
                </p>

                <div className="mt-6 space-y-4">
                  {rubricItems.map((item) => {
                    const clamped = Math.max(1, Math.min(10, Math.round(item.score)));
                    return (
                      <div key={item.label}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#FFFDF5]/90">{item.label}</span>
                          <span className="font-tabular font-bold text-[#FFD700]">
                            {clamped}/10
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#101A17]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#34D399] to-[#FFD700]"
                            style={{ width: `${clamped * 10}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6">
                <button
                  type="button"
                  onClick={() => {
                    onClickFeedback();
                    onShareResult();
                  }}
                  className="btn-festive inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFD700] px-5 py-3.5 text-sm font-bold text-[#101A17] hover:bg-[#FDE047] focus-visible:outline-2 focus-visible:outline-[#FFFDF5]"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Share Santa’s Recommendation</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClickFeedback();
                    onStartAgain();
                  }}
                  className="btn-festive inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-[#FFFDF5] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Find a Gift for Someone Else</span>
                </button>
              </div>
            </div>
          </div>

          {/* Elf Victory & Disappointment Reactions */}
          <div className="rounded-3xl border border-white/10 bg-[#12201B]/90 p-6 sm:p-8">
            <h3 className="font-['Fraunces'] text-2xl font-bold text-[#FFFDF5]">
              How the Elves Reacted
            </h3>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {orderedElves.map((elfId) => {
                const isWinner = decision.winningElf === elfId;
                return (
                  <div
                    key={elfId}
                    className={`flex items-start gap-4 rounded-2xl border p-4 ${
                      isWinner
                        ? 'border-[#FFD700]/60 bg-[#FFD700]/10'
                        : 'border-white/10 bg-[#101A17]/75'
                    }`}
                  >
                    <ElfIllustration
                      elfId={elfId}
                      expression={isWinner ? 'cheer' : 'disappointed'}
                      isSpeaking={isWinner}
                      className="h-20 w-18 shrink-0"
                    />
                    <div>
                      <p className="font-['Fraunces'] text-base font-bold capitalize text-[#FFFDF5]">
                        {elfId}{' '}
                        <span className="text-xs font-semibold text-[#FFD700]">
                          {isWinner ? '· Winner!' : '· Runner-Up'}
                        </span>
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#FFFDF5]/80">
                        “{decision.elfReactions[elfId]}”
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
