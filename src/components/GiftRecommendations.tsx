import React, { useState } from 'react';
import {
  BUDGET_TIERS,
  BudgetTier,
  CouncilResponseMeta,
  GiftRecommendation,
  RecipientProfile,
  formatInr,
  getBudgetMeta,
} from '../types/council';
import { ElfIllustration } from './FestiveIllustrations';
import { GiftComparison } from './GiftComparison';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Columns3,
  Pencil,
  Info,
} from 'lucide-react';

interface GiftRecommendationsProps {
  profile: RecipientProfile;
  gifts: GiftRecommendation[];
  meta: CouncilResponseMeta | null;
  onStartDebate: () => void;
  onRegenerate: (nextBudget?: BudgetTier) => void;
  onEditForm: () => void;
  onClickFeedback: () => void;
}

export const GiftRecommendations: React.FC<GiftRecommendationsProps> = ({
  profile,
  gifts,
  meta,
  onStartDebate,
  onRegenerate,
  onEditForm,
  onClickFeedback,
}) => {
  const [showCompare, setShowCompare] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState<BudgetTier>(profile.budgetTier);
  const budgetMeta = getBudgetMeta(profile.budgetTier);

  const handleBudgetChange = (tier: BudgetTier) => {
    onClickFeedback();
    setSelectedBudget(tier);
    if (tier !== profile.budgetTier) {
      onRegenerate(tier);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      {/* Header & Mode Disclosure */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[#FFD700]">
            STEP 2 · THE THREE PROPOSALS FOR {profile.name.toUpperCase()}
          </p>
          <h1 className="mt-2 font-['Fraunces'] text-3xl font-bold text-[#FFFDF5] sm:text-4xl">
            Three Elves, Three Very Different Gifts
          </h1>
          <p className="mt-2 text-sm text-[#FFFDF5]/75">
            {profile.relationship} · Age {profile.age} · {profile.occasion} · Budget{' '}
            <span className="font-tabular font-semibold text-[#FFD700]">
              {budgetMeta.label}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClickFeedback();
              onEditForm();
            }}
            className="btn-festive inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#FFFDF5] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Letter</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClickFeedback();
              onRegenerate();
            }}
            className="btn-festive inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#FFFDF5] hover:border-[#FFD700]/40 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#FFD700]" />
            <span>Regenerate Gifts</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClickFeedback();
              setShowCompare((v) => !v);
            }}
            aria-expanded={showCompare}
            className={`btn-festive inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-[#FFD700] ${
              showCompare
                ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                : 'border-white/15 bg-white/5 text-[#FFFDF5] hover:bg-white/10'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            <span>{showCompare ? 'Hide Comparison' : 'Compare Side by Side'}</span>
          </button>
        </div>
      </div>

      {/* Explicit Demo / AI Disclosure Banner */}
      {meta?.mode === 'demo' && (
        <div
          role="note"
          className="mt-6 flex items-start gap-3 rounded-2xl border border-[#FFD700]/35 bg-[#FFD700]/10 px-4 py-3 text-xs text-[#FFFDF5]/90 sm:text-sm"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD700]" />
          <div>
            <span className="font-bold text-[#FFD700]">Demo Mode Active:</span>{' '}
            {meta.reason ||
              'Showing personalized sample gift recommendations. Connect a server GEMINI_API_KEY for live AI responses.'}
          </div>
        </div>
      )}

      {/* Quick Change Budget Bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#13211C] p-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs font-semibold text-[#FFFDF5]/80">
          Switch INR Budget & Regenerate:
        </span>
        <div className="flex flex-wrap gap-2">
          {BUDGET_TIERS.map((tier) => {
            const active = selectedBudget === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => handleBudgetChange(tier.id)}
                className={`btn-festive font-tabular rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFD700] ${
                  active
                    ? 'border-[#FFD700] bg-[#8B0000] text-[#FFFDF5]'
                    : 'border-white/15 bg-[#101A17] text-[#FFFDF5]/75 hover:border-[#FFD700]/45'
                }`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Side-by-Side Comparison View */}
      {showCompare && (
        <div className="mt-6 animate-gift-reveal">
          <GiftComparison gifts={gifts} budgetLabel={budgetMeta.label} />
        </div>
      )}

      {/* Three Distinct Gift Cards */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {gifts.map((gift, idx) => {
          const isOliver = gift.elfId === 'oliver';
          const isBella = gift.elfId === 'bella';

          const cardStyle = isOliver
            ? 'border-[#34D399]/35 bg-gradient-to-b from-[#0D382B]/85 to-[#111C18]'
            : isBella
              ? 'border-[#FB7185]/40 bg-gradient-to-b from-[#490B16]/80 to-[#1A1316]'
              : 'border-[#FFD700]/45 bg-gradient-to-b from-[#473005]/75 to-[#1A1B13]';

          const titleAccent = isOliver
            ? 'text-[#34D399]'
            : isBella
              ? 'text-[#FDA4AF]'
              : 'text-[#FFD700]';

          return (
            <article
              key={gift.elfId}
              className={`animate-gift-reveal flex flex-col justify-between rounded-3xl border p-6 shadow-2xl transition-transform duration-200 hover:-translate-y-1 ${cardStyle}`}
              style={{ animationDelay: `${idx * 130}ms` }}
            >
              <div>
                {/* Card Header: Distinct Elf */}
                <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <ElfIllustration
                      elfId={gift.elfId}
                      expression={isOliver ? 'proud' : isBella ? 'heartfelt' : 'cheer'}
                      className="h-16 w-14 shrink-0"
                    />
                    <div>
                      <p className={`text-xs font-bold ${titleAccent}`}>{gift.elfRole}</p>
                      <h2 className="font-['Fraunces'] text-xl font-bold text-[#FFFDF5]">
                        {gift.elfName}’s Pick
                      </h2>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-tabular text-xl font-bold text-[#FFD700]">
                      {formatInr(gift.estimatedPriceInr)}
                    </p>
                    <p
                      className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium ${
                        gift.withinBudget ? 'text-[#34D399]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      {gift.withinBudget ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      <span>{gift.withinBudget ? 'Within Budget' : 'Budget Alert'}</span>
                    </p>
                  </div>
                </div>

                {/* Gift Title & Description */}
                <h3 className="mt-5 font-['Fraunces'] text-2xl font-bold leading-snug text-[#FFFDF5]">
                  {gift.giftName}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#FFFDF5]/85">
                  {gift.description}
                </p>

                {/* Elf's Own Voice */}
                <blockquote className="mt-5 rounded-2xl border border-white/10 bg-[#101A17]/75 p-4 text-sm italic leading-relaxed text-[#FFFDF5]/90">
                  “{gift.elfVoicePitch}”
                </blockquote>

                {/* Structured Reasoning */}
                <dl className="mt-5 space-y-3 border-t border-white/10 pt-4 text-xs leading-relaxed">
                  <div>
                    <dt className="font-semibold text-[#FFD700]">Why It Suits {profile.name}</dt>
                    <dd className="mt-0.5 text-[#FFFDF5]/80">{gift.whySuitable}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#FFD700]">Interest Connection</dt>
                    <dd className="mt-0.5 text-[#FFFDF5]/80">{gift.interestMatch}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#FFD700]">Budget Breakdown</dt>
                    <dd className="mt-0.5 text-[#FFFDF5]/80">{gift.budgetFitReason}</dd>
                  </div>
                </dl>
              </div>
            </article>
          );
        })}
      </div>

      {/* Next Stage CTA: Enter The Great Elf Debate */}
      <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-3xl border border-[#FFD700]/30 bg-gradient-to-r from-[#0B3D2E]/85 via-[#13221D] to-[#4A0606]/85 p-6 sm:flex-row sm:p-8">
        <div>
          <h2 className="font-['Fraunces'] text-2xl font-bold text-[#FFFDF5]">
            Ready to Hear Them Fight for Their Gift?
          </h2>
          <p className="mt-1 text-sm text-[#FFFDF5]/80">
            Step into the candlelit workshop table for The Great Elf Debate before Santa crowns the
            winner.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onClickFeedback();
            onStartDebate();
          }}
          className="btn-festive inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#8B0000] to-[#B21818] px-7 py-4 text-sm font-bold text-[#FFFDF5] shadow-[0_0_28px_rgba(255,215,0,0.3)] ring-2 ring-[#FFD700]/65 hover:shadow-[0_0_40px_rgba(255,215,0,0.5)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
        >
          <span>Enter The Great Elf Debate</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
};
