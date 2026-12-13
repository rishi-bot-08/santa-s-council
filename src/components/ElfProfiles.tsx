import React, { useState } from 'react';
import { ELF_PROFILES, ElfId } from '../types/council';
import { ElfExpression, ElfIllustration } from './FestiveIllustrations';
import { MessageCircle } from 'lucide-react';

interface ElfProfilesProps {
  onClickFeedback: () => void;
  onStartJourney?: () => void;
}

const EXTRA_LINES: Record<ElfId, { text: string; expression: ElfExpression }[]> = {
  oliver: [
    {
      text: 'Why waste money when you can buy something useful?',
      expression: 'proud',
    },
    {
      text: 'I check durability, daily usefulness, and every single rupee against your budget!',
      expression: 'speaking',
    },
    {
      text: 'Zippy suggested a glitter-cannon last week. Santa still hasn’t swept the sleigh.',
      expression: 'eyeroll',
    },
  ],
  bella: [
    {
      text: 'The best gifts come straight from the heart!',
      expression: 'heartfelt',
    },
    {
      text: 'A thoughtful keepsake makes someone feel truly known and cherished.',
      expression: 'gasp',
    },
    {
      text: 'Even Oliver secretly cries when we read personalized notes aloud in the workshop.',
      expression: 'laugh',
    },
  ],
  zippy: [
    {
      text: 'BORING GIFTS? NOT ON MY WATCH!',
      expression: 'cheer',
    },
    {
      text: 'If they don’t gasp, laugh, or spin around when opening it—we haven’t gone bold enough!',
      expression: 'laugh',
    },
    {
      text: 'Trust me! Chaos with a ribbon on top is the finest Christmas tradition!',
      expression: 'scheming',
    },
  ],
};

export const ElfProfiles: React.FC<ElfProfilesProps> = ({
  onClickFeedback,
  onStartJourney,
}) => {
  const [lineIndex, setLineIndex] = useState<Record<ElfId, number>>({
    oliver: 0,
    bella: 0,
    zippy: 0,
  });

  const cycleElfLine = (elfId: ElfId) => {
    onClickFeedback();
    setLineIndex((prev) => ({
      ...prev,
      [elfId]: (prev[elfId] + 1) % EXTRA_LINES[elfId].length,
    }));
  };

  const orderedElves: ElfId[] = ['oliver', 'bella', 'zippy'];

  return (
    <section
      id="meet-the-elves"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold tracking-widest text-[#FFD700]">
          SANTA’S INNER CIRCLE
        </p>
        <h2 className="mt-2 font-['Fraunces'] text-3xl font-bold text-[#FFFDF5] sm:text-4xl">
          Meet the Three Elves of the Council
        </h2>
        <p className="mt-3 text-base text-[#FFFDF5]/75">
          Every person you describe is evaluated by three wildly different minds. Tap any elf to
          hear their philosophy.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {orderedElves.map((elfId) => {
          const profile = ELF_PROFILES[elfId];
          const activeLine = EXTRA_LINES[elfId][lineIndex[elfId]];

          const cardTheme =
            elfId === 'oliver'
              ? 'border-[#34D399]/30 bg-gradient-to-b from-[#0B3D2E]/65 to-[#12201B]/95'
              : elfId === 'bella'
                ? 'border-[#FB7185]/35 bg-gradient-to-b from-[#4F0A14]/65 to-[#1D1518]/95'
                : 'border-[#FFD700]/35 bg-gradient-to-b from-[#4D3404]/55 to-[#1C1D15]/95';

          const badgeColor =
            elfId === 'oliver'
              ? 'text-[#34D399]'
              : elfId === 'bella'
                ? 'text-[#FDA4AF]'
                : 'text-[#FFD700]';

          return (
            <article
              key={elfId}
              className={`group flex flex-col justify-between rounded-2xl border p-6 transition-transform duration-200 hover:-translate-y-1.5 ${cardTheme}`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className={`text-xs font-semibold ${badgeColor}`}>{profile.title}</p>
                    <h3 className="mt-0.5 font-['Fraunces'] text-2xl font-bold text-[#FFFDF5]">
                      {profile.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => cycleElfLine(elfId)}
                    className="btn-festive inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#FFFDF5]/90 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
                    aria-label={`Hear another quote from ${profile.name}`}
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#FFD700]" />
                    <span>Talk</span>
                  </button>
                </div>

                {/* Animated Elf Portrait & Speech Bubble */}
                <div className="mt-5 flex flex-col items-center">
                  <div className="animate-gentle-bob">
                    <ElfIllustration
                      elfId={elfId}
                      expression={activeLine.expression}
                      isSpeaking={lineIndex[elfId] > 0}
                      className="h-40 w-36"
                    />
                  </div>

                  <div className="relative mt-3 w-full rounded-xl border border-white/12 bg-[#101A17]/80 p-4 text-sm leading-relaxed text-[#FFFDF5]/90">
                    <span
                      className="absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-t border-l border-white/12 bg-[#101A17]"
                      aria-hidden="true"
                    />
                    <p className="italic">“{activeLine.text}”</p>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-[#FFFDF5]/80">
                  {profile.personality}
                </p>

                <ul className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs text-[#FFFDF5]/75">
                  {profile.focus.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-current ${badgeColor}`} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {onStartJourney && (
                <button
                  type="button"
                  onClick={() => {
                    onClickFeedback();
                    onStartJourney();
                  }}
                  className="btn-festive mt-6 w-full rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-[#FFFDF5] hover:border-[#FFD700]/50 hover:bg-[#FFD700]/10 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
                >
                  Ask {profile.name} for a Gift Idea
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
