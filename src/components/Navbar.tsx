import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppStage } from '../types/council';

interface NavbarProps {
  currentStage: AppStage;
  historyCount: number;
  onNavigate: (stage: AppStage, anchorId?: string) => void;
  onOpenHistory: () => void;
  onClickFeedback: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentStage,
  historyCount,
  onNavigate,
  onOpenHistory,
  onClickFeedback,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (stage: AppStage, anchorId?: string) => {
    onClickFeedback();
    setMobileOpen(false);
    onNavigate(stage, anchorId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#FFD700]/15 bg-[#101A17]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('landing', 'top')}
          className="font-['Fraunces'] text-lg font-bold tracking-tight text-[#FFD700] whitespace-nowrap shrink-0 hover:text-[#FFFDF5] transition-colors focus-visible:outline-2 focus-visible:outline-[#FFD700] rounded-md px-1"
        >
          Santa’s Gift Council
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#FFFDF5]/80"
        >
          <button
            type="button"
            onClick={() => handleLink('landing', 'how-it-works')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#FFD700] focus-visible:outline-2 focus-visible:outline-[#FFD700] rounded px-1 py-0.5 ${
              currentStage === 'landing' ? 'text-[#FFFDF5]' : ''
            }`}
          >
            Workshop
          </button>
          <button
            type="button"
            onClick={() => handleLink('landing', 'meet-the-elves')}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FFD700] focus-visible:outline-2 focus-visible:outline-[#FFD700] rounded px-1 py-0.5"
          >
            Meet the Elves
          </button>
          <button
            type="button"
            onClick={() => handleLink('form')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#FFD700] focus-visible:outline-2 focus-visible:outline-[#FFD700] rounded px-1 py-0.5 ${
              currentStage === 'form' ? 'text-[#FFD700] underline underline-offset-4' : ''
            }`}
          >
            Gift Letter
          </button>
          <button
            type="button"
            onClick={() => {
              onClickFeedback();
              onOpenHistory();
            }}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FFD700] focus-visible:outline-2 focus-visible:outline-[#FFD700] rounded px-1 py-0.5"
          >
            Saved Gifts{historyCount > 0 ? ` (${historyCount})` : ''}
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('form')}
            className="btn-festive hidden sm:inline-flex items-center justify-center rounded-lg bg-[#8B0000] px-4 py-2 text-xs font-semibold text-[#FFFDF5] ring-1 ring-[#FFD700]/40 hover:bg-[#A61C1C] hover:shadow-[0_0_20px_rgba(255,215,0,0.28)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            Start Gift Journey
          </button>

          <button
            type="button"
            onClick={() => {
              onClickFeedback();
              setMobileOpen((v) => !v);
            }}
            className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 text-[#FFFDF5] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FFD700]"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#101A17] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleLink('landing', 'how-it-works')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#FFFDF5] hover:bg-white/10"
            >
              Workshop
            </button>
            <button
              type="button"
              onClick={() => handleLink('landing', 'meet-the-elves')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#FFFDF5] hover:bg-white/10"
            >
              Meet the Elves
            </button>
            <button
              type="button"
              onClick={() => handleLink('form')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#FFFDF5] hover:bg-white/10"
            >
              Gift Letter
            </button>
            <button
              type="button"
              onClick={() => {
                onClickFeedback();
                setMobileOpen(false);
                onOpenHistory();
              }}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#FFFDF5] hover:bg-white/10"
            >
              Saved Gifts{historyCount > 0 ? ` (${historyCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => handleLink('form')}
              className="mt-1 rounded-lg bg-[#8B0000] px-4 py-3 text-center text-sm font-semibold text-[#FFFDF5] ring-1 ring-[#FFD700]/40"
            >
              Start Gift Journey
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
