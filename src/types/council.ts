export type BudgetTier =
  | 'under-500'
  | '500-1000'
  | '1000-2000'
  | '2000-5000'
  | 'above-5000';

export interface BudgetMeta {
  id: BudgetTier;
  label: string;
  shortLabel: string;
  minInr: number;
  maxInr: number | null;
  description: string;
}

export const BUDGET_TIERS: BudgetMeta[] = [
  {
    id: 'under-500',
    label: 'Under ₹500',
    shortLabel: '< ₹500',
    minInr: 100,
    maxInr: 500,
    description: 'Thoughtful tokens & clever stocking stuffers',
  },
  {
    id: '500-1000',
    label: '₹500–₹1,000',
    shortLabel: '₹500–₹1k',
    minInr: 500,
    maxInr: 1000,
    description: 'Sweet-spot keepsakes & everyday upgrades',
  },
  {
    id: '1000-2000',
    label: '₹1,000–₹2,000',
    shortLabel: '₹1k–₹2k',
    minInr: 1000,
    maxInr: 2000,
    description: 'Standout craft gifts & memorable treats',
  },
  {
    id: '2000-5000',
    label: '₹2,000–₹5,000',
    shortLabel: '₹2k–₹5k',
    minInr: 2000,
    maxInr: 5000,
    description: 'Signature experiences & heirloom quality',
  },
  {
    id: 'above-5000',
    label: 'Above ₹5,000',
    shortLabel: '₹5,000+',
    minInr: 5000,
    maxInr: null,
    description: 'Grand celebration gifts & bucket-list surprises',
  },
];

export function getBudgetMeta(tier: BudgetTier): BudgetMeta {
  return BUDGET_TIERS.find((b) => b.id === tier) ?? BUDGET_TIERS[2];
}

export function isPriceWithinBudget(priceInr: number, tier: BudgetTier): boolean {
  const meta = getBudgetMeta(tier);
  if (!Number.isFinite(priceInr) || priceInr <= 0) return false;
  if (tier === 'under-500') return priceInr <= 500;
  if (meta.maxInr === null) return priceInr >= meta.minInr;
  return priceInr >= meta.minInr && priceInr <= meta.maxInr;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export type ElfId = 'oliver' | 'bella' | 'zippy';

export interface ElfProfile {
  id: ElfId;
  name: string;
  title: string;
  tagline: string;
  personality: string;
  focus: string[];
  accentHex: string;
  surfaceTint: string;
  speechSample: string;
}

export const ELF_PROFILES: Record<ElfId, ElfProfile> = {
  oliver: {
    id: 'oliver',
    name: 'Oliver',
    title: 'The Practical Elf',
    tagline: 'Why waste money when you can buy something useful?',
    personality: 'Intelligent, logical, realistic, and fiercely budget-conscious.',
    focus: [
      'Everyday usefulness & durability',
      'Smart value per rupee',
      'Zero shelf-clutter guarantee',
    ],
    accentHex: '#34D399',
    surfaceTint: 'rgba(11, 61, 46, 0.55)',
    speechSample:
      'Every rupee counts! Give them something they will reach for three times a week, not forget by January.',
  },
  bella: {
    id: 'bella',
    name: 'Bella',
    title: 'The Sentimental Elf',
    tagline: 'The best gifts come straight from the heart!',
    personality: 'Warm, empathetic, poetic, and deeply thoughtful.',
    focus: [
      'Emotional connection & shared memories',
      'Custom, personalized touches',
      'Keepsakes that tell a story',
    ],
    accentHex: '#FB7185',
    surfaceTint: 'rgba(139, 0, 0, 0.42)',
    speechSample:
      'A gift is a love letter wrapped in ribbon. It should make them pause, smile, and feel truly seen.',
  },
  zippy: {
    id: 'zippy',
    name: 'Zippy',
    title: 'The Chaotic Elf',
    tagline: 'BORING GIFTS? NOT ON MY WATCH!',
    personality: 'Mischievous, unpredictable, high-energy, and delightfully absurd.',
    focus: [
      'Jaw-dropping surprise factor',
      'Playful, memorable plot twists',
      'Instant laughter & delight',
    ],
    accentHex: '#FFD700',
    surfaceTint: 'rgba(180, 130, 10, 0.25)',
    speechSample:
      'Wait until they unwrap THIS! If nobody gasps or bursts out laughing, I will eat my own jingle hat!',
  },
};

export interface RecipientProfile {
  name: string;
  age: number;
  relationship: string;
  interests: string[];
  customInterests: string;
  personalities: string[];
  occasion: string;
  budgetTier: BudgetTier;
  additionalNotes: string;
}

export interface GiftRecommendation {
  elfId: ElfId;
  elfName: string;
  elfRole: string;
  giftName: string;
  description: string;
  estimatedPriceInr: number;
  withinBudget: boolean;
  budgetNote: string;
  whySuitable: string;
  interestMatch: string;
  budgetFitReason: string;
  elfVoicePitch: string;
}

export type DebateReaction =
  | 'proud'
  | 'gasp'
  | 'laugh'
  | 'eyeroll'
  | 'cheer'
  | 'scheming'
  | 'heartfelt';

export interface DebateTurn {
  turnNumber: number;
  speaker: ElfId;
  message: string;
  reaction: DebateReaction;
  targetElf?: ElfId;
}

export interface SantaEvaluationScores {
  practical: number;
  emotional: number;
  creativity: number;
  interestAlignment: number;
  budgetFit: number;
}

export interface SantaDecisionResult {
  winningElf: ElfId;
  winningGiftName: string;
  estimatedPriceInr: number;
  whySantaChose: string;
  whyItSuitsRecipient: string;
  heartfeltMessage: string;
  evaluationScores: SantaEvaluationScores;
  elfReactions: Record<ElfId, string>;
}

export interface CouncilResponseMeta {
  mode: 'ai' | 'demo';
  providerLabel: string;
  reason?: string;
}

export interface GiftHistoryEntry {
  id: string;
  createdAt: string;
  recipient: RecipientProfile;
  gifts: GiftRecommendation[];
  debate: DebateTurn[];
  decision: SantaDecisionResult;
  mode: 'ai' | 'demo';
}

export type AppStage =
  | 'landing'
  | 'form'
  | 'gifts'
  | 'debate'
  | 'decision';
