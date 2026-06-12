import React from 'react';

interface CalledBallsProps {
  calledNumbers: number[];
  currentCall: number | null;
}

function getBallColor(num: number): string {
  if (num <= 15) return 'from-blue-500 to-blue-700';
  if (num <= 30) return 'from-red-500 to-red-700';
  if (num <= 45) return 'from-white to-slate-200 !text-slate-900';
  if (num <= 60) return 'from-green-500 to-green-700';
  return 'from-yellow-500 to-orange-600';
}

function getColumn(num: number): string {
  if (num <= 15) return 'B';
  if (num <= 30) return 'I';
  if (num <= 45) return 'N';
  if (num <= 60) return 'G';
  return 'O';
}

const CalledBalls: React.FC<CalledBallsProps> = ({ calledNumbers, currentCall }) => {
  const recent = [...calledNumbers].reverse().slice(0, 12);

  return (
    <div className="w-full">
      {/* Current Ball - ትልቅ ማሳያ */}
      {currentCall && (
        <div className="flex flex-col items-center mb-4">
          <div className={`
            w-20 h-20 rounded-full bg-gradient-to-br ${getBallColor(currentCall)}
            flex flex-col items-center justify-center shadow-2xl animate-ball-drop
            border-4 border-white/20
          `}>
            <span className="text-xs font-black opacity-80 -mb-1">{getColumn(currentCall)}</span>
            <span className="text-2xl font-black">{currentCall}</span>
          </div>
          <span className="text-xs text-slate-400 mt-1 font-medium">አሁን የወጣ</span>
        </div>
      )}

      {/* Recent called numbers */}
      <div className="flex flex-wrap justify-center gap-1.5">
        {recent.slice(1).map((num, i) => (
          <div
            key={num}
            className={`
              w-8 h-8 rounded-full bg-gradient-to-br ${getBallColor(num)}
              flex items-center justify-center text-xs font-black shadow-md
              opacity-${Math.max(30, 100 - i * 8)}
            `}
            style={{ opacity: Math.max(0.3, 1 - i * 0.08) }}
          >
            {num}
          </div>
        ))}
      </div>

      <div className="text-center text-xs text-slate-500 mt-2">
        {calledNumbers.length} / 75 ቁጥሮች ወጥተዋል
      </div>
    </div>
  );
};

export default CalledBalls;
