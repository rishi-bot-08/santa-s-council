import React, { useMemo } from 'react';

interface SnowflakeSpec {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
}

export const SnowfallOverlay: React.FC = () => {
  const flakes = useMemo<SnowflakeSpec[]>(() => {
    return Array.from({ length: 28 }, (_, i) => ({
      id: i,
      left: `${(i * 3.7 + (i % 5) * 4) % 98}%`,
      size: 4 + (i % 4) * 2.5,
      duration: `${10 + (i % 7) * 2.2}s`,
      delay: `${-(i * 0.9)}s`,
      opacity: 0.28 + (i % 4) * 0.14,
    }));
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="animate-snowfall absolute -top-6 rounded-full bg-[#FFFDF5]"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              '--snow-duration': flake.duration,
              animationDelay: flake.delay,
              boxShadow: '0 0 8px rgba(255, 253, 245, 0.45)',
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

export const StringLightsBar: React.FC = () => {
  const bulbs = [
    '#FFD700',
    '#EF4444',
    '#34D399',
    '#FFD700',
    '#FB7185',
    '#34D399',
    '#FFD700',
    '#EF4444',
    '#34D399',
    '#FFD700',
    '#FB7185',
    '#FFD700',
    '#EF4444',
    '#34D399',
    '#FFD700',
    '#FB7185',
  ];

  return (
    <div
      className="pointer-events-none relative w-full overflow-hidden py-1.5 select-none"
      aria-hidden="true"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4">
        {bulbs.map((color, idx) => (
          <div key={idx} className="flex flex-col items-center">
            <span className="h-1.5 w-1 bg-[#29443A]" />
            <span
              className="animate-twinkle h-2.5 w-2 rounded-full"
              style={
                {
                  backgroundColor: color,
                  boxShadow: `0 0 10px ${color}`,
                  '--twinkle-duration': `${2.1 + (idx % 4) * 0.4}s`,
                  animationDelay: `${idx * 0.18}s`,
                } as React.CSSProperties
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export const CelebratoryConfetti: React.FC<{ active: boolean }> = ({ active }) => {
  const pieces = useMemo(() => {
    const colors = ['#FFD700', '#EF4444', '#34D399', '#FFFDF5', '#FB7185'];
    return Array.from({ length: 42 }, (_, i) => ({
      id: i,
      left: `${(i * 2.4) % 98}%`,
      color: colors[i % colors.length],
      duration: `${2.8 + (i % 5) * 0.45}s`,
      delay: `${(i % 8) * 0.12}s`,
      drift: `${(i % 2 === 0 ? 1 : -1) * (24 + (i % 6) * 14)}px`,
      width: 6 + (i % 3) * 3,
      height: 10 + (i % 3) * 4,
    }));
  }, []);

  if (!active) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="animate-confetti absolute top-0 rounded-xs"
          style={
            {
              left: p.left,
              width: `${p.width}px`,
              height: `${p.height}px`,
              backgroundColor: p.color,
              '--confetti-duration': p.duration,
              '--drift': p.drift,
              animationDelay: p.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
