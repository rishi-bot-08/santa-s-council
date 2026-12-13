import express from 'express';
import { z } from 'zod';
import {
  CouncilResponseMeta,
  RecipientProfile,
} from '../../src/types/council.ts';
import { hasGeminiCredentials } from '../config.ts';
import {
  generateDemoDebate,
  generateDemoGifts,
  generateDemoSantaDecision,
} from '../ai/demoEngine.ts';
import {
  generateAIDebate,
  generateAIGifts,
  generateAISantaDecision,
} from '../ai/geminiProvider.ts';

export const councilRouter = express.Router();

const recipientSchema = z.object({
  name: z.string().trim().min(1, 'Recipient name is required').max(80),
  age: z.coerce.number().int().min(1, 'Age must be at least 1').max(120, 'Age must be 120 or under'),
  relationship: z.string().trim().min(1, 'Relationship is required').max(50),
  interests: z.array(z.string().trim()).default([]),
  customInterests: z.string().trim().max(300).default(''),
  personalities: z.array(z.string().trim()).min(1, 'Select at least one personality trait'),
  occasion: z.string().trim().min(1, 'Occasion is required').max(60),
  budgetTier: z.enum(['under-500', '500-1000', '1000-2000', '2000-5000', 'above-5000']),
  additionalNotes: z.string().trim().max(600).default(''),
});

const giftSchema = z.object({
  elfId: z.enum(['oliver', 'bella', 'zippy']),
  elfName: z.string(),
  elfRole: z.string(),
  giftName: z.string(),
  description: z.string(),
  estimatedPriceInr: z.number(),
  withinBudget: z.boolean(),
  budgetNote: z.string(),
  whySuitable: z.string(),
  interestMatch: z.string(),
  budgetFitReason: z.string(),
  elfVoicePitch: z.string(),
});

const debateTurnSchema = z.object({
  turnNumber: z.number(),
  speaker: z.enum(['oliver', 'bella', 'zippy']),
  message: z.string(),
  reaction: z.enum(['proud', 'gasp', 'laugh', 'eyeroll', 'cheer', 'scheming', 'heartfelt']),
  targetElf: z.enum(['oliver', 'bella', 'zippy']).optional(),
});

function formatUpstreamError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('400')) {
    return {
      status: 400,
      message: 'The AI API key appears invalid. Please verify GEMINI_API_KEY or switch to Demo Mode.',
    };
  }
  if (msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'AI API access was denied. Check your server API key permissions or try Demo Mode.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Santa’s workshop AI lines are momentarily busy (rate limit). Wait a moment to retry or explore Demo Mode.',
    };
  }
  return {
    status: 502,
    message: 'Could not reach the AI workshop elves right now. You can retry or continue in Demo Mode.',
  };
}

councilRouter.get('/health', (_req, res) => {
  const aiConfigured = hasGeminiCredentials();
  res.json({
    ok: true,
    aiConfigured,
    mode: aiConfigured ? 'ai' : 'demo',
  });
});

councilRouter.post('/council/gifts', async (req, res) => {
  const forceDemo = req.body?.forceDemo === true;
  const parsed = recipientSchema.safeParse(req.body?.profile ?? req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please complete all required recipient fields.',
    });
    return;
  }

  const profile: RecipientProfile = parsed.data;
  if (profile.interests.length === 0 && !profile.customInterests.trim()) {
    res.status(400).json({
      error: 'Please select or type at least one interest or hobby so the elves can brainstorm!',
    });
    return;
  }

  if (forceDemo || !hasGeminiCredentials()) {
    const meta: CouncilResponseMeta = {
      mode: 'demo',
      providerLabel: 'Demo Mode (Sample Recommendations)',
      reason: forceDemo
        ? 'Running in Demo Mode by user choice.'
        : 'No server AI credentials configured — showing clearly labelled sample recommendations.',
    };
    res.json({
      gifts: generateDemoGifts(profile),
      meta,
    });
    return;
  }

  try {
    const gifts = await generateAIGifts(profile);
    const meta: CouncilResponseMeta = {
      mode: 'ai',
      providerLabel: 'Live AI Gift Council',
    };
    res.json({ gifts, meta });
  } catch (err) {
    console.error('AI gift generation error:', err);
    const { status, message } = formatUpstreamError(err);
    res.status(status).json({ error: message, canUseDemo: true });
  }
});

councilRouter.post('/council/debate', async (req, res) => {
  const forceDemo = req.body?.forceDemo === true;
  const parsedProfile = recipientSchema.safeParse(req.body?.profile);
  const parsedGifts = z.array(giftSchema).length(3).safeParse(req.body?.gifts);

  if (!parsedProfile.success || !parsedGifts.success) {
    res.status(400).json({ error: 'Invalid profile or elf recommendations for debate.' });
    return;
  }

  const profile: RecipientProfile = parsedProfile.data;
  const gifts = parsedGifts.data;

  if (forceDemo || !hasGeminiCredentials()) {
    const meta: CouncilResponseMeta = {
      mode: 'demo',
      providerLabel: 'Demo Mode (Sample Elf Debate)',
      reason: forceDemo
        ? 'Running in Demo Mode by user choice.'
        : 'No server AI credentials configured — showing clearly labelled demonstration debate.',
    };
    res.json({
      debate: generateDemoDebate(profile, gifts),
      meta,
    });
    return;
  }

  try {
    const debate = await generateAIDebate(profile, gifts);
    const meta: CouncilResponseMeta = {
      mode: 'ai',
      providerLabel: 'Live AI Elf Debate',
    };
    res.json({ debate, meta });
  } catch (err) {
    console.error('AI debate generation error:', err);
    const { status, message } = formatUpstreamError(err);
    res.status(status).json({ error: message, canUseDemo: true });
  }
});

councilRouter.post('/council/decision', async (req, res) => {
  const forceDemo = req.body?.forceDemo === true;
  const parsedProfile = recipientSchema.safeParse(req.body?.profile);
  const parsedGifts = z.array(giftSchema).length(3).safeParse(req.body?.gifts);
  const parsedDebate = z.array(debateTurnSchema).min(1).safeParse(req.body?.debate);

  if (!parsedProfile.success || !parsedGifts.success || !parsedDebate.success) {
    res.status(400).json({ error: 'Invalid council context for Santa’s final decision.' });
    return;
  }

  const profile: RecipientProfile = parsedProfile.data;
  const gifts = parsedGifts.data;
  const debate = parsedDebate.data;

  if (forceDemo || !hasGeminiCredentials()) {
    const meta: CouncilResponseMeta = {
      mode: 'demo',
      providerLabel: 'Demo Mode (Sample Santa Verdict)',
      reason: forceDemo
        ? 'Running in Demo Mode by user choice.'
        : 'No server AI credentials configured — showing clearly labelled sample verdict.',
    };
    res.json({
      decision: generateDemoSantaDecision(profile, gifts),
      meta,
    });
    return;
  }

  try {
    const decision = await generateAISantaDecision(profile, gifts, debate);
    const meta: CouncilResponseMeta = {
      mode: 'ai',
      providerLabel: 'Live AI Santa Verdict',
    };
    res.json({ decision, meta });
  } catch (err) {
    console.error('AI Santa decision error:', err);
    const { status, message } = formatUpstreamError(err);
    res.status(status).json({ error: message, canUseDemo: true });
  }
});
