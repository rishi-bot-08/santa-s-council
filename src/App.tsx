import React, { useCallback, useEffect, useState } from 'react';
import {
  AppStage,
  BudgetTier,
  CouncilResponseMeta,
  DebateTurn,
  ElfId,
  GiftHistoryEntry,
  GiftRecommendation,
  RecipientProfile,
  SantaDecisionResult,
  formatInr,
} from './types/council';
import {
  CouncilApiError,
  deleteHistoryEntry,
  loadDraftProfile,
  loadGiftHistory,
  requestElfDebate,
  requestGiftRecommendations,
  requestSantaDecision,
  saveDraftProfile,
  saveGiftToHistory,
} from './services/councilApi';
import { soundEngine } from './utils/soundEffects';
import { SnowfallOverlay, StringLightsBar } from './components/AtmosphereLayer';
import { Navbar } from './components/Navbar';
import { JourneyStepper } from './components/JourneyStepper';
import { LandingPage } from './components/LandingPage';
import { GiftForm } from './components/GiftForm';
import { GiftRecommendations } from './components/GiftRecommendations';
import { ElfDebate } from './components/ElfDebate';
import { SantaDecision } from './components/SantaDecision';
import { LoadingAnimation } from './components/LoadingAnimation';
import { GiftHistoryDrawer } from './components/GiftHistoryDrawer';
import { ToastMessage, ToastNotifications } from './components/ToastNotifications';
import { Footer } from './components/Footer';
import { AlertTriangle, RefreshCw, Sparkles } from 'lucide-react';

const EMPTY_PROFILE: RecipientProfile = {
  name: '',
  age: 25,
  relationship: '',
  interests: [],
  customInterests: '',
  personalities: [],
  occasion: 'Christmas',
  budgetTier: '1000-2000',
  additionalNotes: '',
};

export function App() {
  const [stage, setStage] = useState<AppStage>('landing');
  const [profile, setProfile] = useState<RecipientProfile>(() => loadDraftProfile() ?? EMPTY_PROFILE);
  const [gifts, setGifts] = useState<GiftRecommendation[]>([]);
  const [debate, setDebate] = useState<DebateTurn[]>([]);
  const [decision, setDecision] = useState<SantaDecisionResult | null>(null);
  const [meta, setMeta] = useState<CouncilResponseMeta | null>(null);

  const [loadingTask, setLoadingTask] = useState<'gifts' | 'debate' | 'decision' | null>(null);
  const [errorState, setErrorState] = useState<{
    message: string;
    canUseDemo: boolean;
    retryAction: 'gifts' | 'debate' | 'decision';
  } | null>(null);

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<GiftHistoryEntry[]>(() => loadGiftHistory());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Preserve recipient profile in localStorage whenever user edits
  useEffect(() => {
    saveDraftProfile(profile);
  }, [profile]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEngine.setEnabled(next);
    if (next) {
      soundEngine.playJingleClick();
      pushToast('info', 'Workshop jingle bells turned on!');
    }
  };

  const handleClickFeedback = useCallback(() => {
    soundEngine.playJingleClick();
  }, []);

  const handleNavigate = (targetStage: AppStage, anchorId?: string) => {
    setErrorState(null);
    setStage(targetStage);
    window.setTimeout(() => {
      if (anchorId) {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 40);
  };

  const runGiftGeneration = async (targetProfile: RecipientProfile, forceDemo = false) => {
    setErrorState(null);
    setLoadingTask('gifts');
    setStage('gifts');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const res = await requestGiftRecommendations(targetProfile, forceDemo);
      setGifts(res.gifts);
      setDebate([]);
      setDecision(null);
      setMeta(res.meta);
      soundEngine.playGiftReveal();
      pushToast(
        'success',
        res.meta.mode === 'demo'
          ? 'Three sample elf gift ideas are ready in Demo Mode!'
          : 'Oliver, Bella, and Zippy have unveiled their gift ideas!'
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to reach the workshop elves.';
      setErrorState({
        message: msg,
        canUseDemo: err instanceof CouncilApiError ? err.canUseDemo : true,
        retryAction: 'gifts',
      });
    } finally {
      setLoadingTask(null);
    }
  };

  const runDebateGeneration = async (forceDemo = false) => {
    setErrorState(null);
    setLoadingTask('debate');
    setStage('debate');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const res = await requestElfDebate(profile, gifts, forceDemo);
      setDebate(res.debate);
      setMeta(res.meta);
      pushToast('info', 'The Great Elf Debate has begun around the workshop table!');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'The elves got tongue-tied before the debate.';
      setErrorState({
        message: msg,
        canUseDemo: err instanceof CouncilApiError ? err.canUseDemo : true,
        retryAction: 'debate',
      });
    } finally {
      setLoadingTask(null);
    }
  };

  const runSantaDecision = async (forceDemo = false) => {
    setErrorState(null);
    setLoadingTask('decision');
    setStage('decision');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const res = await requestSantaDecision(profile, gifts, debate, forceDemo);
      setDecision(res.decision);
      setMeta(res.meta);

      const entry: GiftHistoryEntry = {
        id: `${Date.now()}`,
        createdAt: new Date().toISOString(),
        recipient: profile,
        gifts,
        debate,
        decision: res.decision,
        mode: res.meta.mode,
      };
      setHistory(saveGiftToHistory(entry));
      pushToast('success', 'Santa has sealed his decision! Tap the gift box to unwrap it.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Santa could not seal the final scroll.';
      setErrorState({
        message: msg,
        canUseDemo: err instanceof CouncilApiError ? err.canUseDemo : true,
        retryAction: 'decision',
      });
    } finally {
      setLoadingTask(null);
    }
  };

  const handleRegenerateGifts = (nextBudget?: BudgetTier) => {
    const nextProfile = nextBudget ? { ...profile, budgetTier: nextBudget } : profile;
    if (nextBudget) {
      setProfile(nextProfile);
    }
    runGiftGeneration(nextProfile, meta?.mode === 'demo');
  };

  const handleShareResult = async () => {
    if (!decision) return;
    const summary = [
      `🎅 Santa's Gift Council — Winning Gift for ${profile.name}`,
      `🎁 Gift: ${decision.winningGiftName} (${formatInr(decision.estimatedPriceInr)})`,
      `🧝 Winning Elf: ${decision.winningElf.toUpperCase()}`,
      `✨ Why Santa Chose It: ${decision.whySantaChose}`,
      `💌 "${decision.heartfeltMessage}"`,
    ].join('\n');

    try {
      if (navigator.share) {
        await navigator.share({
          title: `Santa's Gift Pick for ${profile.name}`,
          text: summary,
        });
        pushToast('success', 'Gift verdict shared!');
        return;
      }
    } catch {
      // User cancelled share sheet or not supported; fall through to clipboard
    }

    try {
      await navigator.clipboard.writeText(summary);
      pushToast('success', 'Winning gift summary copied to clipboard!');
    } catch {
      pushToast('error', 'Could not copy automatically—please select and copy the card text.');
    }
  };

  const handleStartAgain = () => {
    setProfile(EMPTY_PROFILE);
    setGifts([]);
    setDebate([]);
    setDecision(null);
    setErrorState(null);
    setMeta(null);
    setStage('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    pushToast('info', 'Fresh parchment ready for your next gift recipient!');
  };

  const handleLoadHistoryEntry = (entry: GiftHistoryEntry) => {
    setProfile(entry.recipient);
    setGifts(entry.gifts);
    setDebate(entry.debate);
    setDecision(entry.decision);
    setMeta({
      mode: entry.mode,
      providerLabel:
        entry.mode === 'demo' ? 'Demo Mode (Saved Sample)' : 'Saved AI Council Result',
    });
    setHistoryOpen(false);
    setErrorState(null);
    setStage('decision');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    pushToast('info', `Loaded saved council for ${entry.recipient.name}.`);
  };

  const handleDeleteHistory = (id: string) => {
    setHistory(deleteHistoryEntry(id));
    pushToast('info', 'Removed entry from local gift history.');
  };

  const handleElfSpeakSound = useCallback((elfId: ElfId) => {
    const idx = elfId === 'oliver' ? 0 : elfId === 'bella' ? 1 : 2;
    soundEngine.playElfChime(idx);
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col bg-[#101A17] text-[#FFFDF5]">
      <SnowfallOverlay />

      <Navbar
        currentStage={stage}
        historyCount={history.length}
        onNavigate={handleNavigate}
        onOpenHistory={() => setHistoryOpen(true)}
        onClickFeedback={handleClickFeedback}
      />

      <StringLightsBar />

      <JourneyStepper
        currentStage={stage}
        hasGifts={gifts.length === 3}
        hasDebate={debate.length > 0}
        hasDecision={Boolean(decision)}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onJumpStage={(s) => {
          handleClickFeedback();
          setErrorState(null);
          setStage(s);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="relative z-20 flex-1">
        {loadingTask === 'gifts' && (
          <div className="px-4 py-14">
            <LoadingAnimation
              title="Summoning Oliver, Bella & Zippy..."
              messages={[
                'Checking your budget ledger in Indian Rupees...',
                'Bella is weaving personal memories into ribbon...',
                'Zippy is adding festive chaos to the brainstorming table...',
              ]}
            />
          </div>
        )}

        {loadingTask === 'debate' && (
          <div className="px-4 py-14">
            <LoadingAnimation
              title="Setting Santa’s Oak Council Table..."
              messages={[
                'Lighting the brass candlesticks and pouring hot cocoa...',
                'Oliver is sharpening his red pen for the debate...',
                'Zippy just stole the talking bell!',
              ]}
            />
          </div>
        )}

        {loadingTask === 'decision' && (
          <div className="px-4 py-14">
            <LoadingAnimation
              title="Santa Is Weighing Every Argument..."
              messages={[
                'Reviewing practicality, warmth, and pure delight...',
                'Double-checking every rupee against your budget...',
                'Warming the golden wax seal for the winning scroll...',
              ]}
            />
          </div>
        )}

        {!loadingTask && errorState && (
          <div className="mx-auto my-14 max-w-xl px-4">
            <div className="rounded-3xl border border-[#EF4444]/40 bg-[#3B0A0A]/80 p-8 text-center shadow-2xl">
              <AlertTriangle className="mx-auto h-10 w-10 text-[#FFD700]" />
              <h2 className="mt-4 font-['Fraunces'] text-2xl font-bold text-[#FFFDF5]">
                Workshop Communication Hiccup
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#FFFDF5]/85">
                {errorState.message}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    handleClickFeedback();
                    if (errorState.retryAction === 'gifts') runGiftGeneration(profile, false);
                    if (errorState.retryAction === 'debate') runDebateGeneration(false);
                    if (errorState.retryAction === 'decision') runSantaDecision(false);
                  }}
                  className="btn-festive inline-flex items-center gap-2 rounded-xl bg-[#8B0000] px-5 py-3 text-sm font-bold text-[#FFFDF5] ring-1 ring-[#FFD700]/60 hover:bg-[#A61C1C]"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Retry Live AI</span>
                </button>

                {errorState.canUseDemo && (
                  <button
                    type="button"
                    onClick={() => {
                      handleClickFeedback();
                      if (errorState.retryAction === 'gifts') runGiftGeneration(profile, true);
                      if (errorState.retryAction === 'debate') runDebateGeneration(true);
                      if (errorState.retryAction === 'decision') runSantaDecision(true);
                    }}
                    className="btn-festive inline-flex items-center gap-2 rounded-xl border border-[#FFD700]/50 bg-[#FFD700]/15 px-5 py-3 text-sm font-bold text-[#FFD700] hover:bg-[#FFD700]/25"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Continue in Demo Mode</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {!loadingTask && !errorState && stage === 'landing' && (
          <LandingPage
            onStartJourney={() => handleNavigate('form')}
            onClickFeedback={handleClickFeedback}
          />
        )}

        {!loadingTask && !errorState && stage === 'form' && (
          <GiftForm
            value={profile}
            onChange={setProfile}
            onSubmit={(submitted) => runGiftGeneration(submitted, false)}
            onClickFeedback={handleClickFeedback}
          />
        )}

        {!loadingTask && !errorState && stage === 'gifts' && gifts.length === 3 && (
          <GiftRecommendations
            profile={profile}
            gifts={gifts}
            meta={meta}
            onStartDebate={() => runDebateGeneration(meta?.mode === 'demo')}
            onRegenerate={handleRegenerateGifts}
            onEditForm={() => handleNavigate('form')}
            onClickFeedback={handleClickFeedback}
          />
        )}

        {!loadingTask && !errorState && stage === 'debate' && debate.length > 0 && (
          <ElfDebate
            profile={profile}
            gifts={gifts}
            debate={debate}
            meta={meta}
            onProceedToSanta={() => runSantaDecision(meta?.mode === 'demo')}
            onElfSpeakSound={handleElfSpeakSound}
            onClickFeedback={handleClickFeedback}
          />
        )}

        {!loadingTask && !errorState && stage === 'decision' && decision && (
          <SantaDecision
            profile={profile}
            decision={decision}
            meta={meta}
            onShareResult={handleShareResult}
            onStartAgain={handleStartAgain}
            onSantaFanfare={() => soundEngine.playSantaFanfare()}
            onClickFeedback={handleClickFeedback}
          />
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        onOpenHistory={() => setHistoryOpen(true)}
      />

      <GiftHistoryDrawer
        open={historyOpen}
        entries={history}
        onClose={() => setHistoryOpen(false)}
        onSelectEntry={handleLoadHistoryEntry}
        onDeleteEntry={handleDeleteHistory}
        onClickFeedback={handleClickFeedback}
      />

      <ToastNotifications toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
