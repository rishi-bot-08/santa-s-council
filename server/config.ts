import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

export const CONFIG = {
  port: Number(process.env.PORT) || 3000,
  sqliteDbPath: process.env.SQLITE_DB_PATH?.trim() || './data/nexus_ai.db',
  geminiModel: 'gemini-4-hydrogen',
  twelveDataApiKey: process.env.TWELVE_DATA_API_KEY?.trim() || '',
  alphaVantageApiKey: process.env.ALPHA_VANTAGE_API_KEY?.trim() || '',
  allowedOrigin: process.env.ALLOWED_ORIGIN?.trim() || process.env.APP_URL?.trim() || '',
  quoteCacheTtlMs: 180_000, // 3 minutes
  historyCacheTtlMs: 600_000, // 10 minutes
  fundamentalsCacheTtlMs: 900_000, // 15 minutes
  newsCacheTtlMs: 600_000, // 10 minutes
  searchCacheTtlMs: 300_000, // 5 minutes
  staleFallbackMaxAgeMs: 1_800_000, // 30 minutes max stale real snapshot fallback
  maxAutoRefreshSeconds: 60,
};

let cachedAiClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

export function isGeminiConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}
