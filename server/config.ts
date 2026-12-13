import dotenv from 'dotenv';

dotenv.config();

export const SERVER_CONFIG = {
  port: Number(process.env.PORT || 3000),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: 'gemini-4-hydrogen',
  allowedOrigin: (process.env.ALLOWED_ORIGIN || '').trim(),
};

export function hasGeminiCredentials(): boolean {
  return Boolean(SERVER_CONFIG.geminiApiKey);
}
