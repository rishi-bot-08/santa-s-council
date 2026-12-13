import { GoogleGenAI, Type } from '@google/genai';
import {
  DebateTurn,
  ElfId,
  GiftRecommendation,
  RecipientProfile,
  SantaDecisionResult,
  getBudgetMeta,
  isPriceWithinBudget,
} from '../../src/types/council.ts';
import { SERVER_CONFIG } from '../config.ts';

function getClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: SERVER_CONFIG.geminiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatProfilePrompt(profile: RecipientProfile): string {
  const budget = getBudgetMeta(profile.budgetTier);
  const allInterests = [
    ...profile.interests,
    ...profile.customInterests
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  ];

  return [
    `Recipient Name: ${profile.name}`,
    `Age: ${profile.age}`,
    `Relationship to Giver: ${profile.relationship}`,
    `Occasion: ${profile.occasion}`,
    `Interests & Hobbies: ${allInterests.length > 0 ? allInterests.join(', ') : 'General lifestyle'}`,
    `Personality Traits: ${profile.personalities.length > 0 ? profile.personalities.join(', ') : 'Warm and thoughtful'}`,
    `Strict Budget Range (INR): ${budget.label} (Minimum ₹${budget.minInr}${budget.maxInr ? `, Maximum ₹${budget.maxInr}` : ' or above'})`,
    profile.additionalNotes?.trim() ? `Additional Notes: ${profile.additionalNotes.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

const ELF_SYSTEM_INSTRUCTIONS: Record<ElfId, string> = {
  oliver: `You are OLIVER, THE PRACTICAL ELF in Santa's Gift Council.
Personality: Intelligent, logical, realistic, detail-oriented, and fiercely budget-conscious.
Catchphrase vibe: "Why waste money when you can buy something useful?"
Rules:
1. Propose ONE concrete, practical, genuinely useful gift that fits the recipient's age, relationship, interests, and STRICT INR budget.
2. Focus on everyday utility, durability, build quality, and smart value per rupee.
3. Never invent real-time product availability, store names, or shopping URLs.
4. Your estimatedPriceInr MUST strictly lie inside the requested INR budget range.
5. Keep your elfVoicePitch sharp, witty, logical, and distinctly Oliver.`,

  bella: `You are BELLA, THE SENTIMENTAL ELF in Santa's Gift Council.
Personality: Emotional, caring, thoughtful, poetic, and deeply creative.
Catchphrase vibe: "The best gifts come straight from the heart!"
Rules:
1. Propose ONE meaningful, heartfelt, personalized or memory-rich gift (completely different from purely utilitarian gadgets or gag toys) that fits the recipient's age, relationship, interests, and STRICT INR budget.
2. Focus on emotional connection, personal touches, storytelling, and lasting memories.
3. Never invent real-time product availability, store names, or shopping URLs.
4. Your estimatedPriceInr MUST strictly lie inside the requested INR budget range.
5. Keep your elfVoicePitch warm, tender, evocative, and distinctly Bella.`,

  zippy: `You are ZIPPY, THE CHAOTIC ELF in Santa's Gift Council.
Personality: Funny, unpredictable, energetic, theatrical, and delightfully mischievous.
Catchphrase vibe: "BORING GIFTS? NOT ON MY WATCH!"
Rules:
1. Propose ONE surprising, playful, unusual, or hilarious gift idea (never boring, never plain) that still genuinely delights THIS recipient and respects their STRICT INR budget.
2. Focus on surprise factor, memorable unboxing joy, humor, and creative twists on their hobbies.
3. Never invent real-time product availability, store names, or shopping URLs.
4. Your estimatedPriceInr MUST strictly lie inside the requested INR budget range.
5. Keep your elfVoicePitch bursting with playful energy, exclamation, and distinctly Zippy.`,
};

const ELF_META: Record<ElfId, { name: string; role: string }> = {
  oliver: { name: 'Oliver', role: 'The Practical Elf' },
  bella: { name: 'Bella', role: 'The Sentimental Elf' },
  zippy: { name: 'Zippy', role: 'The Chaotic Elf' },
};

async function generateSingleElfGift(
  ai: GoogleGenAI,
  elfId: ElfId,
  profile: RecipientProfile,
  correctionHint?: string
): Promise<GiftRecommendation> {
  const budget = getBudgetMeta(profile.budgetTier);
  const prompt = [
    `Analyze this gift recipient and propose ONE unforgettable gift idea from your unique perspective as ${ELF_META[elfId].name}:`,
    '',
    formatProfilePrompt(profile),
    '',
    `IMPORTANT: estimatedPriceInr must be an integer in Indian Rupees strictly inside ${budget.label}.`,
    correctionHint ? `\nCRITICAL CORRECTION REQUIRED: ${correctionHint}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: SERVER_CONFIG.geminiModel,
    contents: prompt,
    config: {
      systemInstruction: ELF_SYSTEM_INSTRUCTIONS[elfId],
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          giftName: { type: Type.STRING },
          description: { type: Type.STRING },
          estimatedPriceInr: { type: Type.INTEGER },
          whySuitable: { type: Type.STRING },
          interestMatch: { type: Type.STRING },
          budgetFitReason: { type: Type.STRING },
          elfVoicePitch: { type: Type.STRING },
        },
        required: [
          'giftName',
          'description',
          'estimatedPriceInr',
          'whySuitable',
          'interestMatch',
          'budgetFitReason',
          'elfVoicePitch',
        ],
      },
    },
  });

  const raw = JSON.parse((response.text ?? '{}').trim()) as {
    giftName: string;
    description: string;
    estimatedPriceInr: number;
    whySuitable: string;
    interestMatch: string;
    budgetFitReason: string;
    elfVoicePitch: string;
  };

  const price = Math.round(Number(raw.estimatedPriceInr) || budget.minInr);
  const withinBudget = isPriceWithinBudget(price, profile.budgetTier);

  return {
    elfId,
    elfName: ELF_META[elfId].name,
    elfRole: ELF_META[elfId].role,
    giftName: raw.giftName,
    description: raw.description,
    estimatedPriceInr: price,
    withinBudget,
    budgetNote: withinBudget
      ? `Verified within ${budget.label}`
      : `Flagged: ₹${price.toLocaleString('en-IN')} falls outside ${budget.label}`,
    whySuitable: raw.whySuitable,
    interestMatch: raw.interestMatch,
    budgetFitReason: raw.budgetFitReason,
    elfVoicePitch: raw.elfVoicePitch,
  };
}

export async function generateAIGifts(profile: RecipientProfile): Promise<GiftRecommendation[]> {
  const ai = getClient();
  const budget = getBudgetMeta(profile.budgetTier);
  const elves: ElfId[] = ['oliver', 'bella', 'zippy'];

  // Three separate AI calls with distinct system instructions
  const initialResults = await Promise.all(
    elves.map((elfId) => generateSingleElfGift(ai, elfId, profile))
  );

  // Budget compliance validation & automatic re-request if any elf strays outside INR range
  const validated = await Promise.all(
    initialResults.map(async (gift) => {
      if (gift.withinBudget) return gift;
      const rangeDesc = budget.maxInr
        ? `between ₹${budget.minInr} and ₹${budget.maxInr}`
        : `at least ₹${budget.minInr}`;
      return generateSingleElfGift(
        ai,
        gift.elfId,
        profile,
        `Your previous estimate (₹${gift.estimatedPriceInr}) violated the budget. Propose a gift strictly priced ${rangeDesc} INR.`
      );
    })
  );

  return validated;
}

export async function generateAIDebate(
  profile: RecipientProfile,
  gifts: GiftRecommendation[]
): Promise<DebateTurn[]> {
  const ai = getClient();
  const giftSummary = gifts
    .map(
      (g) =>
        `- ${g.elfName} (${g.elfRole}): "${g.giftName}" (₹${g.estimatedPriceInr}) — ${g.description}`
    )
    .join('\n');

  const prompt = `Write a lively, hilarious, 8-turn Christmas table debate between Oliver, Bella, and Zippy arguing over their gift picks for this recipient:

${formatProfilePrompt(profile)}

Their proposed gifts:
${giftSummary}

Rules:
- Exactly 8 turns (turnNumber 1 to 8).
- Each elf MUST directly respond to previous turns' arguments, defend their own gift, and tease or critique the others.
- Stay deeply relevant to ${profile.name}, their interests, occasion (${profile.occasion}), and budget (${getBudgetMeta(profile.budgetTier).label}).
- Oliver is sharp, logical, and budget-focused; Bella is emotional, tender, and sentimental; Zippy is loud, absurd, hilarious, and chaotic.
- Each turn must be punchy (1-3 sentences, conversational dialogue) and include a character reaction ('proud' | 'gasp' | 'laugh' | 'eyeroll' | 'cheer' | 'scheming' | 'heartfelt').`;

  const response = await ai.models.generateContent({
    model: SERVER_CONFIG.geminiModel,
    contents: prompt,
    config: {
      systemInstruction:
        'You are a comedy & storytelling screenwriter scripting a live animated debate around Santa Claus’s oak workshop table. Never output markdown or stage notes outside the JSON schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            turnNumber: { type: Type.INTEGER },
            speaker: { type: Type.STRING, enum: ['oliver', 'bella', 'zippy'] },
            message: { type: Type.STRING },
            reaction: {
              type: Type.STRING,
              enum: ['proud', 'gasp', 'laugh', 'eyeroll', 'cheer', 'scheming', 'heartfelt'],
            },
            targetElf: { type: Type.STRING, enum: ['oliver', 'bella', 'zippy'] },
          },
          required: ['turnNumber', 'speaker', 'message', 'reaction'],
        },
      },
    },
  });

  const turns = JSON.parse((response.text ?? '[]').trim()) as DebateTurn[];
  return turns.slice(0, 10).map((t, i) => ({
    ...t,
    turnNumber: i + 1,
  }));
}

export async function generateAISantaDecision(
  profile: RecipientProfile,
  gifts: GiftRecommendation[],
  debate: DebateTurn[]
): Promise<SantaDecisionResult> {
  const ai = getClient();

  const giftSummary = gifts
    .map(
      (g) =>
        `- ${g.elfId.toUpperCase()} (${g.elfName}): "${g.giftName}" | ₹${g.estimatedPriceInr} | Within budget: ${g.withinBudget} | Match: ${g.interestMatch}`
    )
    .join('\n');

  const debateExcerpt = debate
    .map((d) => `${d.speaker.toUpperCase()}: "${d.message}"`)
    .join('\n');

  const prompt = `You are SANTA CLAUS sitting on your golden workshop throne. Weigh the three elves' proposals and their debate carefully, then crown the ONE most genuinely suitable gift for this recipient.

RECIPIENT PROFILE:
${formatProfilePrompt(profile)}

THE THREE PROPOSALS:
${giftSummary}

DEBATE HIGHLIGHTS:
${debateExcerpt}

Evaluate all three across:
1. Practical usefulness
2. Emotional value
3. Creativity
4. Recipient's specific interests
5. Budget compatibility (${getBudgetMeta(profile.budgetTier).label})

Pick the single best winningElf ('oliver' | 'bella' | 'zippy') based on genuine suitability—never pick at random and strongly prefer an option that is withinBudget.
Also provide evaluationScores (integers 1 to 10 for the winning gift across the 5 criteria) and short in-character reactions from all three elves (oliver, bella, zippy) reacting to your verdict (winner celebrating, the other two reacting in character).`;

  const response = await ai.models.generateContent({
    model: SERVER_CONFIG.geminiModel,
    contents: prompt,
    config: {
      systemInstruction:
        'You are wise, warm-hearted, perceptive Santa Claus. Deliver a deeply reasoned, joyful, personalized Christmas verdict in JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          winningElf: { type: Type.STRING, enum: ['oliver', 'bella', 'zippy'] },
          winningGiftName: { type: Type.STRING },
          estimatedPriceInr: { type: Type.INTEGER },
          whySantaChose: { type: Type.STRING },
          whyItSuitsRecipient: { type: Type.STRING },
          heartfeltMessage: { type: Type.STRING },
          evaluationScores: {
            type: Type.OBJECT,
            properties: {
              practical: { type: Type.INTEGER },
              emotional: { type: Type.INTEGER },
              creativity: { type: Type.INTEGER },
              interestAlignment: { type: Type.INTEGER },
              budgetFit: { type: Type.INTEGER },
            },
            required: ['practical', 'emotional', 'creativity', 'interestAlignment', 'budgetFit'],
          },
          elfReactions: {
            type: Type.OBJECT,
            properties: {
              oliver: { type: Type.STRING },
              bella: { type: Type.STRING },
              zippy: { type: Type.STRING },
            },
            required: ['oliver', 'bella', 'zippy'],
          },
        },
        required: [
          'winningElf',
          'winningGiftName',
          'estimatedPriceInr',
          'whySantaChose',
          'whyItSuitsRecipient',
          'heartfeltMessage',
          'evaluationScores',
          'elfReactions',
        ],
      },
    },
  });

  const decision = JSON.parse((response.text ?? '{}').trim()) as SantaDecisionResult;
  const matchedGift = gifts.find((g) => g.elfId === decision.winningElf) ?? gifts[0];

  return {
    ...decision,
    winningGiftName: matchedGift.giftName,
    estimatedPriceInr: matchedGift.estimatedPriceInr,
  };
}
