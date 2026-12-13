import React, { useEffect, useState } from 'react';
import { AnimatedGiftBox } from './FestiveIllustrations';

interface LoadingAnimationProps {
  title: string;
  messages: string[];
}

export const LoadingAnimation: React.FC<LoadingAnimationProps> = ({
  title,
  messages,
}) => {
  const [msgIdx, setMsgIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMsgIdx((prev) => (prev + 1) % messages.length);
    }, 1700);
    return () => window.clearInterval(timer);
  }, [messages.length]);

  return (
    <div
      className="mx-auto flex min-h-[420px] max-w-2xl flex-col items-center justify-center rounded-3xl border border-[#FFD700]/25 bg-[#12201B]/90 px-6 py-14 text-center shadow-2xl"
      role="status"
      aria-live="polite"
    >
      <div className="animate-gentle-bob">
        <AnimatedGiftBox opened={false} className="h-32 w-32" />
      </div>

      <h2 className="mt-4 font-['Fraunces'] text-2xl font-bold text-[#FFD700] sm:text-3xl">
        {title}
      </h2>

      <p className="mt-3 min-h-[1.5rem] text-sm text-[#FFFDF5]/85">
        {messages[msgIdx]}
      </p>

      <div className="mt-6 flex items-center gap-2" aria-hidden="true">
        <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#34D399]" />
        <span
          className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#FB7185]"
          style={{ animationDelay: '0.18s' }}
        />
        <span
          className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#FFD700]"
          style={{ animationDelay: '0.36s' }}
        />
      </div>
    </div>
  );
};
