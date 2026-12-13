import {
  CouncilResponseMeta,
  DebateTurn,
  GiftHistoryEntry,
  GiftRecommendation,
  RecipientProfile,
  SantaDecisionResult,
} from '../types/council';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const DRAFT_KEY = 'santas_gift_council_draft_v1';
const HISTORY_KEY = 'santas_gift_council_history_v1';

export class CouncilApiError extends Error {
  canUseDemo: boolean;
  status: number;

  constructor(message: string, status = 500, canUseDemo = true) {
    super(message);
    this.name = 'CouncilApiError';
    this.status = status;
    this.canUseDemo = canUseDemo;
  }
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new CouncilApiError(
      data?.error || 'Santa’s workshop encountered an unexpected hiccup.',
      res.status,
      Boolean(data?.canUseDemo ?? true)
    );
  }
  return data as T;
}

export async function fetchCouncilHealth(): Promise<{
  ok: boolean;
  aiConfigured: boolean;
  mode: 'ai' | 'demo';
}> {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) {
    return { ok: false, aiConfigured: false, mode: 'demo' };
  }
  return res.json();
}

export async function requestGiftRecommendations(
  profile: RecipientProfile,
  forceDemo = false
): Promise<{ gifts: GiftRecommendation[]; meta: CouncilResponseMeta }> {
  return postJson('/api/council/gifts', { profile, forceDemo });
}

export async function requestElfDebate(
  profile: RecipientProfile,
  gifts: GiftRecommendation[],
  forceDemo = false
): Promise<{ debate: DebateTurn[]; meta: CouncilResponseMeta }> {
  return postJson('/api/council/debate', { profile, gifts, forceDemo });
}

export async function requestSantaDecision(
  profile: RecipientProfile,
  gifts: GiftRecommendation[],
  debate: DebateTurn[],
  forceDemo = false
): Promise<{ decision: SantaDecisionResult; meta: CouncilResponseMeta }> {
  return postJson('/api/council/decision', { profile, gifts, debate, forceDemo });
}

export function saveDraftProfile(profile: RecipientProfile): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDraftProfile(): RecipientProfile | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as RecipientProfile;
  } catch {
    return null;
  }
}

export function clearDraftProfile(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore
  }
}

export function loadGiftHistory(): GiftHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GiftHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveGiftToHistory(entry: GiftHistoryEntry): GiftHistoryEntry[] {
  const existing = loadGiftHistory().filter((item) => item.id !== entry.id);
  const updated = [entry, ...existing].slice(0, 15);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function deleteHistoryEntry(id: string): GiftHistoryEntry[] {
  const updated = loadGiftHistory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}
