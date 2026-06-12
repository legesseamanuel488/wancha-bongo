import React from 'react';
import { generateCard, BINGO_COLUMNS } from '../utils/bingo';

interface BingoCardProps {
  cardNumber: number;
  calledNumbers: number[];
  markedNumbers: number[];
  onMark: (num: number) => void;
  winningIndices: [number, number][];
  isAuto: boolean;
  disabled?: boolean;
}

const BingoCard: React.FC<BingoCardProps> = ({
  cardNumber, calledNumbers, markedNumbers, onMark, winningIndices, isAuto, disabled
}) => {
  const matrix = generateCard(cardNumber);

  const isWinning = (r: number, c: number) =>
    winningIndices.some(([wr, wc]) => wr === r && wc === c);

  const isMarked = (val: number | string) =>
    val === '⭐' || (typeof val === 'number' && (markedNumbers.includes(val) || (isAuto && calledNumbers.includes(val))));

  const isCalled = (val: number | string) =>
    typeof val === 'number' && calledNumbers.includes(val);

  const handleClick = (val: number | string) => {
    if (disabled || val === '⭐' || typeof val !== 'number') return;
    if (!isCalled(val)) return;
    onMark(val);
  };

  return (
    <div className="w-full max-w-xs mx-auto">
      {/* Header: B I N G O */}
      <div className="grid grid-cols-5 gap-1 mb-1">
        {BINGO_COLUMNS.map(col => (
          <div key={col} className="flex items-center justify-center h-8 rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-700 text-white font-black text-sm shadow-md">
            {col}
          </div>
        ))}
      </div>

      {/* Card Grid */}
      <div className="grid grid-cols-5 gap-1">
        {matrix.map((row, r) =>
          row.map((val, c) => {
            const winning = isWinning(r, c);
            const marked = isMarked(val);
            const called = isCalled(val);
            const isFree = val === '⭐';

            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleClick(val)}
                disabled={disabled || isFree || !called}
                className={`
                  card-cell h-12 text-sm font-bold rounded-lg transition-all duration-150
                  ${winning
                    ? 'bg-gradient-to-br from-yellow-400 to-orange-500 text-white shadow-lg shadow-yellow-500/30 scale-105 animate-bingo-flash'
                    : marked
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                    : called && !isAuto
                    ? 'bg-emerald-500/20 border-2 border-emerald-500 text-emerald-300 cursor-pointer hover:bg-emerald-500/30'
                    : isFree
                    ? 'bg-gradient-to-br from-pink-500 to-rose-600 text-white text-lg cursor-default'
                    : 'bg-slate-800 text-slate-300 cursor-default'}
                `}
              >
                {val}
              </button>
            );
          })
        )}
      </div>

      <div className="mt-2 text-center text-xs text-slate-500 font-medium">
        ካርድ #{cardNumber}
      </div>
    </div>
  );
};

export default BingoCard;
