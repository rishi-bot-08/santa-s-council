import React, { useState } from 'react';
import { ArrowRight, Sparkles, ScrollText, MessageSquareHeart, Crown, Gift } from 'lucide-react';
import {
  AnimatedGiftBox,
  DecoratedTreeSvg,
  ElfIllustration,
  SantaIllustration,
} from './FestiveIllustrations';
import { ElfProfiles } from './ElfProfiles';

interface LandingPageProps {
  onStartJourney: () => void;
  onClickFeedback: () => void;
}

const JOURNEY_STEPS = [
  {
    number: '01',
    title: 'Write to Santa',
    description:
      'Share their age, personality, favorite hobbies, occasion, and your exact budget in Indian Rupees.',
    icon: ScrollText,
  },
  {
    number: '02',
    title: 'Three Elves Brainstorm',
    description:
      'Oliver, Bella, and Zippy each craft a completely unique gift matched to their personality.',
    icon: Gift,
  },
  {
    number: '03',
    title: 'The Great Elf Debate',
    description:
      'Watch the three elves argue, gasp, and defend their gifts live around Santa’s oak council table.',
    icon: MessageSquareHeart,
  },
  {
    number: '04',
    title: 'Santa’s Golden Verdict',
    description:
      'Santa weighs practicality, emotion, creativity, interests, and budget to crown the winning gift.',
    icon: Crown,
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartJourney,
  onClickFeedback,
}) => {
  const [heroBoxOpened, setHeroBoxOpened] = useState(false);

  return (
    <div id="top" className="relative">
      {/* HERO SECTION: Enter Santa's Magical Workshop */}
      <section className="relative overflow-hidden border-b border-[#FFD700]/15">
        {/* Background Workshop Illustration + Contrast Scrim */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#0B3D2E] via-[#101A17] to-[#420707]"
          aria-hidden="true"
        >
          <img
            src="/src/assets/images/workshop_hero_scene_1797150658658.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-35"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#101A17]/80 via-[#101A17]/70 to-[#101A17]" />
        </div>

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          {/* Left Narrative Column */}
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-[#FFD700]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>ENTER SANTA’S MAGICAL WORKSHOP</span>
            </p>

            <h1 className="mt-4 font-['Fraunces'] text-4xl font-bold leading-[1.08] tracking-tight text-[#FFFDF5] sm:text-5xl lg:text-[3.5rem]">
              🎅 WELCOME TO SANTA’S GIFT COUNCIL
            </h1>

            <p className="mt-4 font-['Fraunces'] text-xl font-medium text-[#FFD700] sm:text-2xl">
              Three Elves. Three Personalities. One Perfect Gift.
            </p>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#FFFDF5]/85">
              Finding the perfect gift is no longer difficult. Let Santa’s smartest, sweetest, and
              craziest elves help you!
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  onClickFeedback();
                  onStartJourney();
                }}
                className="btn-festive group inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-[#8B0000] to-[#B21818] px-7 py-4 text-sm font-bold tracking-wide text-[#FFFDF5] shadow-[0_0_32px_rgba(255,215,0,0.32)] ring-2 ring-[#FFD700]/70 hover:shadow-[0_0_44px_rgba(255,215,0,0.52)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD700]"
              >
                <span>START YOUR GIFT JOURNEY</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>

              <a
                href="#how-it-works"
                onClick={() => onClickFeedback()}
                className="inline-flex items-center gap-2 rounded-xl border border-[#FFFDF5]/20 bg-[#101A17]/70 px-5 py-4 text-sm font-medium text-[#FFFDF5]/90 backdrop-blur-sm transition-colors hover:border-[#FFD700]/50 hover:text-[#FFD700] focus-visible:outline-2 focus-visible:outline-[#FFD700]"
              >
                See How It Works
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#FFFDF5]/70">
              <span>Personalized INR Budgets</span>
              <span aria-hidden="true">·</span>
              <span>Live Animated Elf Debate</span>
              <span aria-hidden="true">·</span>
              <span>Santa’s Reasoned Verdict</span>
            </div>
          </div>

          {/* Right Animated Workshop Stage */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-[#FFD700]/25 bg-[#0B3D2E]/45 p-6 shadow-2xl backdrop-blur-md sm:p-8">
              {/* Decorative trees & interactive gift box */}
              <div className="pointer-events-none absolute -bottom-2 left-2 opacity-65">
                <DecoratedTreeSvg className="h-28 w-20" />
              </div>
              <div className="pointer-events-none absolute -bottom-2 right-2 opacity-65">
                <DecoratedTreeSvg className="h-28 w-20" />
              </div>

              {/* Sparkles */}
              <span
                className="animate-sparkle pointer-events-none absolute top-6 left-10 text-lg text-[#FFD700]"
                aria-hidden="true"
              >
                ✦
              </span>
              <span
                className="animate-sparkle pointer-events-none absolute top-10 right-12 text-sm text-[#FFFDF5]"
                style={{ animationDelay: '1.1s' }}
                aria-hidden="true"
              >
                ✧
              </span>

              {/* Santa + 3 Elves Ensemble */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="animate-gentle-bob">
                  <SantaIllustration waving className="h-44 w-44 sm:h-52 sm:w-52" />
                </div>

                <div className="-mt-4 grid w-full max-w-md grid-cols-3 items-end gap-2">
                  <div className="flex flex-col items-center">
                    <ElfIllustration elfId="oliver" expression="proud" className="h-28 w-24 sm:h-32 sm:w-28" />
                    <span className="mt-1 text-xs font-semibold text-[#34D399]">Oliver</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <ElfIllustration elfId="bella" expression="heartfelt" className="h-28 w-24 sm:h-32 sm:w-28" />
                    <span className="mt-1 text-xs font-semibold text-[#FDA4AF]">Bella</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <ElfIllustration elfId="zippy" expression="cheer" className="h-28 w-24 sm:h-32 sm:w-28" />
                    <span className="mt-1 text-xs font-semibold text-[#FFD700]">Zippy</span>
                  </div>
                </div>

                {/* Interactive Surprise Gift Box */}
                <button
                  type="button"
                  onClick={() => {
                    onClickFeedback();
                    setHeroBoxOpened((v) => !v);
                  }}
                  className="mt-4 flex items-center gap-3 rounded-xl border border-[#FFD700]/30 bg-[#101A17]/80 px-4 py-2 text-left transition-colors hover:border-[#FFD700]/70 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
                >
                  <AnimatedGiftBox opened={heroBoxOpened} className="h-12 w-12 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-[#FFD700]">
                      {heroBoxOpened ? 'Workshop Magic Unlocked!' : 'Tap to Peek Inside'}
                    </p>
                    <p className="text-xs text-[#FFFDF5]/75">
                      {heroBoxOpened
                        ? 'Three custom gift ideas + a heated elf debate await inside.'
                        : 'Open a sample workshop gift box'}
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how-it-works"
        className="border-b border-white/10 bg-[#0D1613] py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold tracking-widest text-[#FFD700]">
                THE CHRISTMAS STORY JOURNEY
              </p>
              <h2 className="mt-2 font-['Fraunces'] text-3xl font-bold text-[#FFFDF5] sm:text-4xl">
                How the Gift Council Works
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#FFFDF5]/75">
              From your letter to Santa’s final golden seal, every step unfolds around a real
              recipient profile.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14231E]/80 p-6 transition-transform duration-200 hover:-translate-y-1 hover:border-[#FFD700]/35"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-['Fraunces'] text-2xl font-bold text-[#FFD700]">
                        {step.number}.
                      </span>
                      <Icon className="h-5 w-5 text-[#FFD700]/80" />
                    </div>
                    <h3 className="mt-4 font-['Fraunces'] text-xl font-semibold text-[#FFFDF5]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#FFFDF5]/75">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* MEET THE THREE ELVES */}
      <ElfProfiles onClickFeedback={onClickFeedback} onStartJourney={onStartJourney} />
    </div>
  );
};
