import { ThinkingLevel, Type } from '@google/genai';
import type { ForecastOutput, JudgeOutput } from '../../src/types/nexus.ts';
import { callGeminiJson, type EvidencePacket } from '../agents/researchEngine.ts';

export async function generateEvidenceForecast(
  packet: EvidencePacket,
  judge: JudgeOutput
): Promise<ForecastOutput> {
  const schema = {
    type: Type.OBJECT,
    properties: {
      primaryHorizon: { type: Type.STRING },
      direction: {
        type: Type.STRING,
        enum: ['OUTPERFORM_INDEX', 'NEUTRAL_RANGE', 'UNDERPERFORM_INDEX', 'INSUFFICIENT_DATA'],
      },
      estimatedProbabilityPct: { type: Type.NUMBER },
      methodology: { type: Type.STRING },
      reasoning: { type: Type.STRING },
      horizonBreakdown: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            horizon: { type: Type.STRING },
            direction: {
              type: Type.STRING,
              enum: ['OUTPERFORM_INDEX', 'NEUTRAL_RANGE', 'UNDERPERFORM_INDEX', 'INSUFFICIENT_DATA'],
            },
            estimatedProbabilityPct: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
          },
          required: ['horizon', 'direction', 'estimatedProbabilityPct', 'reasoning'],
        },
      },
      supportingEvidence: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            point: { type: Type.STRING },
            sourceId: { type: Type.STRING },
          },
          required: ['point', 'sourceId'],
        },
      },
      riskFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
      confidenceLimitations: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: [
      'primaryHorizon',
      'direction',
      'estimatedProbabilityPct',
      'methodology',
      'reasoning',
      'horizonBreakdown',
      'supportingEvidence',
      'riskFactors',
      'confidenceLimitations',
    ],
  };

  const raw = await callGeminiJson<
    Omit<
      ForecastOutput,
      'probabilityClassification' | 'benchmark' | 'quantitativeInputs' | 'dataTimestamp'
    >
  >({
    systemInstruction: `You are the Probabilistic Forecasting Module of NEXUS AI.
RULES:
1. Generate a MODEL-ESTIMATED probability (between 20 and 80—never 0%, 99%, or 100% certainty) grounded strictly in the historical trend/volatility/drawdown stats, fundamentals, news, and Judge verdict.
2. NEVER claim statistical calibration or backtested hit rates unless proven. Clearly explain why the probability reflects the weight of evidence and uncertainty.
3. Provide 3 horizons in horizonBreakdown: "1 Week", "4 Weeks", and "3 Months".
4. If market price or historical data is UNAVAILABLE, set direction to INSUFFICIENT_DATA and explain the limitation.`,
    prompt: `EVIDENCE PACKET:\n${packet.promptContext}\n\nJUDGE AGENT CONCLUSION:\n${JSON.stringify(judge, null, 2)}\n\nProduce the probabilistic forecast relative to NIFTY 50.`,
    schema,
    thinkingLevel: ThinkingLevel.LOW,
  });

  const clampProb = (n: number) => Math.max(15, Math.min(85, Math.round(n)));

  return {
    primaryHorizon: raw.primaryHorizon || '4 Weeks',
    direction: raw.direction,
    estimatedProbabilityPct: clampProb(raw.estimatedProbabilityPct),
    probabilityClassification: 'MODEL_ESTIMATED',
    benchmark: 'NIFTY 50 (^NSEI)',
    methodology: raw.methodology,
    reasoning: raw.reasoning,
    horizonBreakdown: (raw.horizonBreakdown || []).map((h) => ({
      horizon: h.horizon,
      direction: h.direction,
      estimatedProbabilityPct: clampProb(h.estimatedProbabilityPct),
      reasoning: h.reasoning,
    })),
    supportingEvidence: (raw.supportingEvidence || []).map((e) => ({
      point: e.point,
      sourceId: e.sourceId && packet.sourceIndexMap.has(e.sourceId) ? e.sourceId : null,
    })),
    riskFactors: raw.riskFactors || [],
    confidenceLimitations: [
      'Probabilities are AI model-estimated directional weights based on retrieved data, NOT statistically calibrated historical odds.',
      ...(raw.confidenceLimitations || []),
    ],
    quantitativeInputs: {
      periodReturnPct: packet.history.stats.periodReturnPct,
      annualizedVolatilityPct: packet.history.stats.annualizedVolatilityPct,
      maxDrawdownPct: packet.history.stats.maxDrawdownPct,
    },
    dataTimestamp: packet.quote.marketTimestamp || packet.quote.retrievalTimestamp,
  };
}
