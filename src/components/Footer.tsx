import React from 'react';
import { AppStage } from '../types/council';

interface FooterProps {
  onNavigate: (stage: AppStage, anchorId?: string) => void;
  onOpenHistory: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenHistory }) => {
  return (
    <footer className="border-t border-[#FFD700]/15 bg-[#0C1412] py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
        <div>
          <p className="font-['Fraunces'] text-lg font-bold text-[#FFD700]">
            Santa’s Gift Council
          </p>
          <p className="mt-1 text-xs text-[#FFFDF5]/65">
            Three Elves. Three Personalities. One Perfect Gift.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#FFFDF5]/75"
        >
          <button
            type="button"
            onClick={() => onNavigate('landing', 'top')}
            className="hover:text-[#FFD700] focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            Workshop Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('landing', 'meet-the-elves')}
            className="hover:text-[#FFD700] focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            Meet the Elves
          </button>
          <button
            type="button"
            onClick={() => onNavigate('form')}
            className="hover:text-[#FFD700] focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            Gift Letter
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="hover:text-[#FFD700] focus-visible:outline-2 focus-visible:outline-[#FFD700]"
          >
            Gift History
          </button>
        </nav>

        <p className="text-xs text-[#FFFDF5]/55">
          North Pole Workshop · Craftfully built for thoughtful gifting
        </p>
      </div>
    </footer>
  );
};
