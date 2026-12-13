import React, { useMemo, useState } from 'react';
import {
  BUDGET_TIERS,
  BudgetTier,
  RecipientProfile,
} from '../types/council';
import { Check, Gift, Sparkles, Wand2, AlertCircle } from 'lucide-react';

interface GiftFormProps {
  value: RecipientProfile;
  onChange: (next: RecipientProfile) => void;
  onSubmit: (profile: RecipientProfile) => void;
  onClickFeedback: () => void;
}

const RELATIONSHIPS = [
  'Friend',
  'Mother',
  'Father',
  'Sister',
  'Brother',
  'Partner',
  'Colleague',
  'Other',
];

const OCCASIONS = [
  'Christmas',
  'Birthday',
  'Anniversary',
  'Graduation',
  'Just Because',
  'Housewarming',
  'Promotion',
];

const INTEREST_CHIPS = [
  'Coffee & Tea',
  'Books & Reading',
  'Music',
  'Gaming',
  'Cooking & Baking',
  'Travel',
  'Fitness & Yoga',
  'Photography',
  'Art & Sketching',
  'Tech & Gadgets',
  'Gardening',
  'Movies & Cinema',
  'Board Games',
  'Skincare & Wellness',
];

const PERSONALITY_TRAITS = [
  'Funny',
  'Creative',
  'Calm',
  'Adventurous',
  'Emotional',
  'Practical',
  'Tech-Savvy',
  'Bookish',
  'Foodie',
  'Playful',
];

interface FormErrors {
  name?: string;
  age?: string;
  relationship?: string;
  interests?: string;
  personalities?: string;
  occasion?: string;
}

export const GiftForm: React.FC<GiftFormProps> = ({
  value,
  onChange,
  onSubmit,
  onClickFeedback,
}) => {
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const completionPercent = useMemo(() => {
    let score = 0;
    if (value.name.trim()) score += 18;
    if (value.age >= 1 && value.age <= 120) score += 14;
    if (value.relationship) score += 14;
    if (value.interests.length > 0 || value.customInterests.trim()) score += 18;
    if (value.personalities.length > 0) score += 18;
    if (value.occasion) score += 10;
    if (value.budgetTier) score += 8;
    return Math.min(100, score);
  }, [value]);

  const validate = (profile: RecipientProfile): FormErrors => {
    const next: FormErrors = {};
    if (!profile.name.trim()) {
      next.name = 'Please tell Santa who this gift is for!';
    }
    if (!Number.isFinite(profile.age) || profile.age < 1 || profile.age > 120) {
      next.age = 'Please enter a valid age between 1 and 120.';
    }
    if (!profile.relationship) {
      next.relationship = 'Select your relationship to this person.';
    }
    if (profile.interests.length === 0 && !profile.customInterests.trim()) {
      next.interests = 'Pick at least one hobby chip or type their favorite interests.';
    }
    if (profile.personalities.length === 0) {
      next.personalities = 'Select at least one personality trait so the elves know their vibe.';
    }
    if (!profile.occasion) {
      next.occasion = 'Select the gift occasion.';
    }
    return next;
  };

  const updateField = <K extends keyof RecipientProfile>(
    key: K,
    fieldValue: RecipientProfile[K]
  ) => {
    const next = { ...value, [key]: fieldValue };
    onChange(next);
    if (submittedOnce) {
      setErrors(validate(next));
    }
  };

  const toggleChip = (listKey: 'interests' | 'personalities', item: string) => {
    onClickFeedback();
    const current = value[listKey];
    const next = current.includes(item)
      ? current.filter((x) => x !== item)
      : [...current, item];
    updateField(listKey, next);
  };

  const fillSample = () => {
    onClickFeedback();
    const sample: RecipientProfile = {
      name: 'Aarav',
      age: 26,
      relationship: 'Friend',
      interests: ['Coffee & Tea', 'Photography', 'Music'],
      customInterests: 'Indie vinyl records, weekend trekking',
      personalities: ['Creative', 'Funny', 'Adventurous'],
      occasion: 'Christmas',
      budgetTier: '1000-2000',
      additionalNotes: 'Loves cozy winter mornings and quirky desk items that spark conversation.',
    };
    onChange(sample);
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onClickFeedback();
    setSubmittedOnce(true);
    const nextErrors = validate(value);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      onSubmit(value);
    }
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-[#FFD700]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>STEP 1 · LETTER TO SANTA</span>
          </p>
          <h1 className="mt-2 font-['Fraunces'] text-3xl font-bold text-[#FFFDF5] sm:text-4xl">
            Tell Us About Your Person
          </h1>
          <p className="mt-2 text-sm text-[#FFFDF5]/75">
            Every detail shapes Oliver, Bella, and Zippy’s gift proposals and fuels their live
            debate.
          </p>
        </div>

        <button
          type="button"
          onClick={fillSample}
          className="btn-festive inline-flex items-center gap-2 self-start rounded-xl border border-[#FFD700]/35 bg-[#FFD700]/10 px-4 py-2.5 text-xs font-semibold text-[#FFD700] hover:bg-[#FFD700]/20 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span>Try Sample Recipient</span>
        </button>
      </div>

      {/* Animated Letter Progress Indicator */}
      <div className="mb-6 rounded-2xl border border-white/10 bg-[#14231E]/80 p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#FFFDF5]/85">Letter Completeness</span>
          <span className="font-tabular font-semibold text-[#FFD700]">{completionPercent}%</span>
        </div>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#101A17]"
          role="progressbar"
          aria-valuenow={completionPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#8B0000] via-[#D97706] to-[#FFD700] transition-all duration-300"
            style={{ width: `${completionPercent}%` }}
          />
        </div>
      </div>

      {/* Main Letter Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-7 rounded-3xl border border-[#FFD700]/25 bg-gradient-to-b from-[#162721]/95 to-[#101A17]/95 p-6 shadow-2xl sm:p-8"
      >
        {/* Row 1: Name, Age, Relationship */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label
              htmlFor="recipient-name"
              className="block text-sm font-semibold text-[#FFFDF5]"
            >
              Recipient’s Name <span className="text-[#FB7185]">*</span>
            </label>
            <input
              id="recipient-name"
              type="text"
              value={value.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g., Priya, Mom, Rohan"
              className="mt-2 w-full rounded-xl border border-white/15 bg-[#101A17] px-4 py-3 text-sm text-[#FFFDF5] placeholder-[#FFFDF5]/35 focus:border-[#FFD700] focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#FCA5A5]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.name}</span>
              </p>
            )}
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="recipient-age"
              className="block text-sm font-semibold text-[#FFFDF5]"
            >
              Age <span className="text-[#FB7185]">*</span>
            </label>
            <input
              id="recipient-age"
              type="number"
              min={1}
              max={120}
              value={value.age || ''}
              onChange={(e) => updateField('age', Number(e.target.value))}
              placeholder="25"
              className="font-tabular mt-2 w-full rounded-xl border border-white/15 bg-[#101A17] px-4 py-3 text-sm text-[#FFFDF5] placeholder-[#FFFDF5]/35 focus:border-[#FFD700] focus:outline-none"
            />
            {errors.age && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#FCA5A5]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.age}</span>
              </p>
            )}
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="recipient-relationship"
              className="block text-sm font-semibold text-[#FFFDF5]"
            >
              Relationship <span className="text-[#FB7185]">*</span>
            </label>
            <select
              id="recipient-relationship"
              value={value.relationship}
              onChange={(e) => {
                onClickFeedback();
                updateField('relationship', e.target.value);
              }}
              className="mt-2 w-full rounded-xl border border-white/15 bg-[#101A17] px-4 py-3 text-sm text-[#FFFDF5] focus:border-[#FFD700] focus:outline-none"
            >
              <option value="">Choose relationship...</option>
              {RELATIONSHIPS.map((rel) => (
                <option key={rel} value={rel}>
                  {rel}
                </option>
              ))}
            </select>
            {errors.relationship && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#FCA5A5]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.relationship}</span>
              </p>
            )}
          </div>
        </div>

        {/* Interests & Hobbies */}
        <div>
          <label className="block text-sm font-semibold text-[#FFFDF5]">
            Interests & Hobbies <span className="text-[#FB7185]">*</span>
          </label>
          <p className="mt-1 text-xs text-[#FFFDF5]/65">
            Select as many as fit, or type your own below.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {INTEREST_CHIPS.map((chip) => {
              const selected = value.interests.includes(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => toggleChip('interests', chip)}
                  aria-pressed={selected}
                  className={`btn-festive inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFD700] ${
                    selected
                      ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                      : 'border-white/15 bg-[#101A17]/80 text-[#FFFDF5]/80 hover:border-white/35'
                  }`}
                >
                  {selected && <Check className="h-3.5 w-3.5" />}
                  <span>{chip}</span>
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={value.customInterests}
            onChange={(e) => updateField('customInterests', e.target.value)}
            placeholder="Other specific interests (e.g., watercolor painting, cricket, mechanical keyboards)"
            aria-label="Custom interests and hobbies"
            className="mt-3 w-full rounded-xl border border-white/15 bg-[#101A17] px-4 py-2.5 text-sm text-[#FFFDF5] placeholder-[#FFFDF5]/35 focus:border-[#FFD700] focus:outline-none"
          />
          {errors.interests && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#FCA5A5]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.interests}</span>
            </p>
          )}
        </div>

        {/* Personality Traits */}
        <div>
          <label className="block text-sm font-semibold text-[#FFFDF5]">
            Personality Vibe <span className="text-[#FB7185]">*</span>
          </label>
          <p className="mt-1 text-xs text-[#FFFDF5]/65">
            Helps Santa decide between Oliver’s logic, Bella’s heart, and Zippy’s chaos.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {PERSONALITY_TRAITS.map((trait) => {
              const selected = value.personalities.includes(trait);
              return (
                <button
                  key={trait}
                  type="button"
                  onClick={() => toggleChip('personalities', trait)}
                  aria-pressed={selected}
                  className={`btn-festive inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFD700] ${
                    selected
                      ? 'border-[#34D399] bg-[#0B3D2E] text-[#34D399]'
                      : 'border-white/15 bg-[#101A17]/80 text-[#FFFDF5]/80 hover:border-white/35'
                  }`}
                >
                  {selected && <Check className="h-3.5 w-3.5" />}
                  <span>{trait}</span>
                </button>
              );
            })}
          </div>
          {errors.personalities && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#FCA5A5]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.personalities}</span>
            </p>
          )}
        </div>

        {/* Occasion */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="gift-occasion"
              className="block text-sm font-semibold text-[#FFFDF5]"
            >
              Gift Occasion <span className="text-[#FB7185]">*</span>
            </label>
            <select
              id="gift-occasion"
              value={value.occasion}
              onChange={(e) => {
                onClickFeedback();
                updateField('occasion', e.target.value);
              }}
              className="mt-2 w-full rounded-xl border border-white/15 bg-[#101A17] px-4 py-3 text-sm text-[#FFFDF5] focus:border-[#FFD700] focus:outline-none"
            >
              {OCCASIONS.map((occ) => (
                <option key={occ} value={occ}>
                  {occ}
                </option>
              ))}
            </select>
            {errors.occasion && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#FCA5A5]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.occasion}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="additional-notes"
              className="block text-sm font-semibold text-[#FFFDF5]"
            >
              Additional Clues (Optional)
            </label>
            <input
              id="additional-notes"
              type="text"
              value={value.additionalNotes}
              onChange={(e) => updateField('additionalNotes', e.target.value)}
              placeholder="Inside jokes, allergies, or what they already own"
              className="mt-2 w-full rounded-xl border border-white/15 bg-[#101A17] px-4 py-3 text-sm text-[#FFFDF5] placeholder-[#FFFDF5]/35 focus:border-[#FFD700] focus:outline-none"
            />
          </div>
        </div>

        {/* Interactive INR Budget Selector */}
        <div>
          <label className="block text-sm font-semibold text-[#FFFDF5]">
            Budget in Indian Rupees (INR) <span className="text-[#FB7185]">*</span>
          </label>
          <p className="mt-1 text-xs text-[#FFFDF5]/65">
            Oliver verifies every single recommendation stays strictly within your chosen tier.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-5">
            {BUDGET_TIERS.map((tier) => {
              const active = value.budgetTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => {
                    onClickFeedback();
                    updateField('budgetTier', tier.id as BudgetTier);
                  }}
                  aria-pressed={active}
                  className={`btn-festive flex flex-col items-start rounded-xl border p-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-[#FFD700] ${
                    active
                      ? 'border-[#FFD700] bg-[#8B0000]/75 text-[#FFFDF5] shadow-[0_0_20px_rgba(255,215,0,0.22)]'
                      : 'border-white/15 bg-[#101A17]/80 text-[#FFFDF5]/80 hover:border-[#FFD700]/45'
                  }`}
                >
                  <span className="font-tabular text-sm font-bold text-[#FFD700]">
                    {tier.label}
                  </span>
                  <span className="mt-1 text-[11px] leading-snug text-[#FFFDF5]/70">
                    {tier.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit CTA */}
        <div className="border-t border-white/10 pt-6">
          <button
            type="submit"
            className="btn-festive flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#8B0000] via-[#A61C1C] to-[#8B0000] px-6 py-4 text-base font-bold text-[#FFFDF5] shadow-[0_0_32px_rgba(255,215,0,0.28)] ring-2 ring-[#FFD700]/65 hover:shadow-[0_0_46px_rgba(255,215,0,0.48)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD700]"
          >
            <Gift className="h-5 w-5 text-[#FFD700]" />
            <span>🎁 LET THE ELVES FIND YOUR GIFT!</span>
          </button>
        </div>
      </form>
    </section>
  );
};
