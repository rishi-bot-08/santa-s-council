import React, { useEffect, useMemo, useState } from 'react';
import {
  CouncilResponseMeta,
  DebateReaction,
  DebateTurn,
  ElfId,
  GiftRecommendation,
  RecipientProfile,
} from '../types/council';
import { ElfIllustration } from './FestiveIllustrations';
import {
  Crown,
  FastForward,
  Info,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from 'lucide-react';

interface ElfDebateProps {
  profile: RecipientProfile;
  gifts: GiftRecommendation[];
  debate: DebateTurn[];
  meta: CouncilResponseMeta | null;
  onProceedToSanta: () => void;
  onElfSpeakSound: (elfId: ElfId) => void;
  onClickFeedback: () => void;
}

const REACTION_LABEL: Record<DebateReaction, string> = {
  proud: 'beams proudly',
  gasp: 'gasps in shock!',
  laugh: 'bursts out laughing!',
  eyeroll: 'rolls eyes dramatically',
  cheer: 'cheers wildly!',
  scheming: 'rubs hands mischievously',
  heartfelt: 'places hand on heart',
};

export const ElfDebate: React.FC<ElfDebateProps> = ({
  profile,
  gifts,
  debate,
  meta,
  onProceedToSanta,
  onElfSpeakSound,
  onClickFeedback,
}) => {
  const [visibleTurnIndex, setVisibleTurnIndex] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const currentTurn = debate[visibleTurnIndex] ?? debate[0];
  const fullMessage = currentTurn?.message ?? '';
  const isTurnTypingComplete = typedChars >= fullMessage.length;
  const isDebateComplete =
    visibleTurnIndex >= debate.length - 1 && isTurnTypingComplete;

  // Trigger subtle elf chime when a new turn starts
  useEffect(() => {
    if (currentTurn) {
      onElfSpeakSound(currentTurn.speaker);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleTurnIndex]);

  // Typing animation for current speech bubble
  useEffect(() => {
    if (!currentTurn) return;
    if (typedChars >= fullMessage.length) return;

    const speedMs = isPlaying ? 18 : 8;
    const timer = window.setTimeout(() => {
      setTypedChars((c) => Math.min(fullMessage.length, c + 2));
    }, speedMs);

    return () => window.clearTimeout(timer);
  }, [currentTurn, fullMessage.length, typedChars, isPlaying]);

  // Auto-advance to next turn once typing completes
  useEffect(() => {
    if (!isPlaying || !isTurnTypingComplete) return;
    if (visibleTurnIndex >= debate.length - 1) return;

    const pauseTimer = window.setTimeout(() => {
      setVisibleTurnIndex((idx) => Math.min(debate.length - 1, idx + 1));
      setTypedChars(0);
    }, 1850);

    return () => window.clearTimeout(pauseTimer);
  }, [isPlaying, isTurnTypingComplete, visibleTurnIndex, debate.length]);

  const handleNextLine = () => {
    onClickFeedback();
    if (!isTurnTypingComplete) {
      setTypedChars(fullMessage.length);
      return;
    }
    if (visibleTurnIndex < debate.length - 1) {
      setVisibleTurnIndex((idx) => idx + 1);
      setTypedChars(0);
    }
  };

  const handleSkipAll = () => {
    onClickFeedback();
    const lastIdx = Math.max(0, debate.length - 1);
    setVisibleTurnIndex(lastIdx);
    setTypedChars(debate[lastIdx]?.message.length ?? 0);
    setIsPlaying(false);
  };

  const handleReplay = () => {
    onClickFeedback();
    setVisibleTurnIndex(0);
    setTypedChars(0);
    setIsPlaying(true);
  };

  const progressPercent = useMemo(() => {
    if (debate.length === 0) return 0;
    return Math.round(((visibleTurnIndex + 1) / debate.length) * 100);
  }, [visibleTurnIndex, debate.length]);

  const orderedElves: ElfId[] = ['oliver', 'bella', 'zippy'];

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[#FFD700]">
            STEP 3 · THE GREAT ELF DEBATE
          </p>
          <h1 className="mt-2 font-['Fraunces'] text-3xl font-bold text-[#FFFDF5] sm:text-4xl">
            Live Around Santa’s Christmas Table
          </h1>
          <p className="mt-2 text-sm text-[#FFFDF5]/75">
            Oliver, Bella, and Zippy are arguing over the best gift for {profile.name}. Watch them
            defend their picks!
          </p>
        </div>

        {/* Debate Playback Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onClickFeedback();
              setIsPlaying((p) => !p);
            }}
            className="btn-festive inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#FFFDF5] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Resume'}</span>
          </button>

          <button
            type="button"
            onClick={handleNextLine}
            disabled={isDebateComplete}
            className="btn-festive inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#FFFDF5] hover:bg-white/10 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Next Line</span>
          </button>

          <button
            type="button"
            onClick={handleSkipAll}
            disabled={isDebateComplete}
            className="btn-festive inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#FFFDF5] hover:bg-white/10 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            <FastForward className="h-3.5 w-3.5" />
            <span>Show All</span>
          </button>

          <button
            type="button"
            onClick={handleReplay}
            className="btn-festive inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#FFFDF5] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Replay</span>
          </button>
        </div>
      </div>

      {meta?.mode === 'demo' && (
        <div
          role="note"
          className="mt-5 flex items-start gap-3 rounded-2xl border border-[#FFD700]/35 bg-[#FFD700]/10 px-4 py-3 text-xs text-[#FFFDF5]/90 sm:text-sm"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD700]" />
          <div>
            <span className="font-bold text-[#FFD700]">Demonstration Debate:</span>{' '}
            {meta.reason || 'Sample debate script generated for Demo Mode.'}
          </div>
        </div>
      )}

      {/* Debate Progress Bar */}
      <div className="mt-6 rounded-2xl border border-white/10 bg-[#14231E]/85 p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#FFFDF5]/85">
            Debate Round {visibleTurnIndex + 1} of {debate.length}
          </span>
          <span className="font-tabular font-semibold text-[#FFD700]">{progressPercent}%</span>
        </div>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#101A17]"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#34D399] via-[#FB7185] to-[#FFD700] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* ARENA STAGE: Christmas Council Table with 3 Elves */}
      <div className="relative mt-6 overflow-hidden rounded-3xl border border-[#FFD700]/30 bg-[#101A17] shadow-2xl">
        {/* Background Table Artwork */}
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#0B3D2E]/60 to-[#101A17]"
          aria-hidden="true"
        >
          <img
            src="/src/assets/images/council_table_scene_1797150660107.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full scale-[1.03] object-cover opacity-35"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101A17] via-[#101A17]/65 to-[#101A17]/75" />
        </div>

        <div className="relative z-10 p-5 sm:p-8">
          {/* Active Speaker Speech Bubble */}
          {currentTurn && (
            <div className="mx-auto mb-8 max-w-3xl rounded-2xl border border-[#FFD700]/45 bg-[#101A17]/92 p-5 shadow-2xl backdrop-blur-md sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <span
                  className={`font-['Fraunces'] text-lg font-bold capitalize ${
                    currentTurn.speaker === 'oliver'
                      ? 'text-[#34D399]'
                      : currentTurn.speaker === 'bella'
                        ? 'text-[#FDA4AF]'
                        : 'text-[#FFD700]'
                  }`}
                >
                  {currentTurn.speaker}
                </span>
                <span className="text-xs italic text-[#FFFDF5]/70">
                  *{REACTION_LABEL[currentTurn.reaction]}*
                </span>
              </div>

              <p className="mt-3 min-h-[3.5rem] text-base leading-relaxed text-[#FFFDF5] sm:text-lg">
                “{fullMessage.slice(0, typedChars)}”
                {!isTurnTypingComplete && (
                  <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-[#FFD700]" />
                )}
              </p>
            </div>
          )}

          {/* Three Elves Around the Table */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {orderedElves.map((elfId) => {
              const isSpeaker = currentTurn?.speaker === elfId;
              const isTarget = currentTurn?.targetElf === elfId;
              const gift = gifts.find((g) => g.elfId === elfId);

              const borderClass = isSpeaker
                ? elfId === 'oliver'
                  ? 'border-[#34D399] bg-[#0B3D2E]/85 shadow-[0_0_28px_rgba(52,211,153,0.28)]'
                  : elfId === 'bella'
                    ? 'border-[#FB7185] bg-[#5E0E1C]/85 shadow-[0_0_28px_rgba(251,113,133,0.28)]'
                    : 'border-[#FFD700] bg-[#523706]/85 shadow-[0_0_28px_rgba(255,215,0,0.28)]'
                : 'border-white/15 bg-[#101A17]/75 opacity-80';

              const expression = isSpeaker
                ? currentTurn.reaction
                : isTarget
                  ? 'gasp'
                  : 'idle';

              return (
                <div
                  key={elfId}
                  className={`flex flex-col items-center rounded-2xl border p-4 text-center backdrop-blur-sm transition-all duration-300 ${borderClass} ${
                    isSpeaker ? '-translate-y-1.5' : ''
                  }`}
                >
                  <ElfIllustration
                    elfId={elfId}
                    expression={expression}
                    isSpeaking={isSpeaker}
                    className="h-32 w-28 sm:h-36 sm:w-32"
                  />

                  <p className="mt-2 font-['Fraunces'] text-lg font-bold capitalize text-[#FFFDF5]">
                    {elfId}
                  </p>
                  <p className="mt-0.5 text-xs text-[#FFD700]/90 line-clamp-1">
                    {gift?.giftName}
                  </p>
                  <p className="mt-2 min-h-[1rem] text-[11px] font-medium text-[#FFFDF5]/70">
                    {isSpeaker
                      ? 'Speaking now...'
                      : isTarget
                        ? 'Reacting!'
                        : 'Listening'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Debate Transcript Log */}
      <div className="mt-8 rounded-2xl border border-white/10 bg-[#12201B]/85 p-5 sm:p-6">
        <h2 className="font-['Fraunces'] text-xl font-bold text-[#FFFDF5]">
          Debate Transcript
        </h2>
        <div className="mt-4 space-y-3">
          {debate.slice(0, visibleTurnIndex + 1).map((turn) => {
            const nameColor =
              turn.speaker === 'oliver'
                ? 'text-[#34D399]'
                : turn.speaker === 'bella'
                  ? 'text-[#FDA4AF]'
                  : 'text-[#FFD700]';
            return (
              <div
                key={turn.turnNumber}
                className="flex flex-col gap-1 border-b border-white/10 pb-3 last:border-b-0 last:pb-0 sm:flex-row sm:items-baseline sm:gap-3"
              >
                <span className={`w-20 shrink-0 text-xs font-bold uppercase ${nameColor}`}>
                  {turn.speaker}
                </span>
                <p className="flex-1 text-sm text-[#FFFDF5]/85">{turn.message}</p>
                <span className="shrink-0 text-[11px] italic text-[#FFFDF5]/55">
                  {REACTION_LABEL[turn.reaction]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summon Santa CTA */}
      <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-3xl border border-[#FFD700]/40 bg-gradient-to-r from-[#4A0606]/90 via-[#1C2017] to-[#0B3D2E]/90 p-6 sm:flex-row sm:p-8">
        <div>
          <h2 className="font-['Fraunces'] text-2xl font-bold text-[#FFD700]">
            {isDebateComplete
              ? 'The Council Has Spoken — Santa Is Ready!'
              : 'Ready for Santa’s Final Verdict?'}
          </h2>
          <p className="mt-1 text-sm text-[#FFFDF5]/85">
            Santa will evaluate usefulness, emotional warmth, creativity, interests, and budget to
            crown one winning gift.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onClickFeedback();
            onProceedToSanta();
          }}
          className="btn-festive inline-flex items-center gap-3 rounded-2xl bg-[#FFD700] px-7 py-4 text-sm font-bold text-[#101A17] shadow-[0_0_32px_rgba(255,215,0,0.42)] hover:bg-[#FDE047] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF5]"
        >
          <Crown className="h-4 w-4" />
          <span>Reveal Santa’s Final Decision</span>
        </button>
      </div>
    </section>
  );
};
