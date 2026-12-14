import React from 'react';

interface DiceDieProps {
  value: number;
  isRolling: boolean;
  disabled?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
}

export const DiceDie: React.FC<DiceDieProps> = ({
  value,
  isRolling,
  disabled = false,
  onClick,
  size = 'md',
}) => {
  // Generate pip positions for 1..6
  const renderPips = (val: number) => {
    const pips: React.ReactNode[] = [];
    const positions: Record<number, string[]> = {
      1: ['col-start-2 row-start-2'],
      2: ['col-start-1 row-start-1', 'col-start-3 row-start-3'],
      3: ['col-start-1 row-start-1', 'col-start-2 row-start-2', 'col-start-3 row-start-3'],
      4: [
        'col-start-1 row-start-1',
        'col-start-3 row-start-1',
        'col-start-1 row-start-3',
        'col-start-3 row-start-3',
      ],
      5: [
        'col-start-1 row-start-1',
        'col-start-3 row-start-1',
        'col-start-2 row-start-2',
        'col-start-1 row-start-3',
        'col-start-3 row-start-3',
      ],
      6: [
        'col-start-1 row-start-1',
        'col-start-3 row-start-1',
        'col-start-1 row-start-2',
        'col-start-3 row-start-2',
        'col-start-1 row-start-3',
        'col-start-3 row-start-3',
      ],
    };

    const curPips = positions[val] || positions[1];
    curPips.forEach((pos, idx) => {
      pips.push(
        <div
          key={idx}
          className={`w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-slate-900 shadow-inner ${pos}`}
        />
      );
    });

    return pips;
  };

  const sizeClasses = {
    sm: 'w-12 h-12 p-1.5',
    md: 'w-20 h-20 p-2.5',
    lg: 'w-28 h-28 p-3.5',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isRolling}
      aria-label={`Dice showing ${value}. Click to roll.`}
      className={`relative inline-flex items-center justify-center rounded-2xl bg-gradient-to-br from-amber-50 via-white to-amber-100/90 text-slate-900 shadow-xl shadow-amber-500/10 border-2 border-amber-300/80 transition-all duration-200 select-none ${
        sizeClasses[size]
      } ${
        isRolling
          ? 'animate-dice-shake scale-105 ring-4 ring-amber-400/50'
          : disabled
          ? 'opacity-60 cursor-not-allowed'
          : 'hover:scale-105 active:scale-95 hover:border-amber-400 cursor-pointer hover:shadow-amber-500/25'
      }`}
    >
      <div className="grid grid-cols-3 grid-rows-3 w-full h-full items-center justify-items-center">
        {renderPips(value)}
      </div>

      {/* Gloss reflection overlay */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/40 to-transparent pointer-events-none" />
    </button>
  );
};
