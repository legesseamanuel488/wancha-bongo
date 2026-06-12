import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, Trophy, Zap, RotateCcw } from 'lucide-react';
import BingoCard from '../components/BingoCard';
import CalledBalls from '../components/CalledBalls';
import { generateCard, checkBingo, distanceToBingo, calculatePrize } from '../utils/bingo';

interface GameViewProps {
  stakeAmount: number;
  userId: number;
  balance: number;
  onBack: () => void;
  onWin: (prize: number) => void;
  haptic: (type: 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning') => void;
}

type GameStatus = 'selecting' | 'countdown' | 'playing' | 'won' | 'lost';

// Card selection - ከ1-400 ያለ ካርድ ለምረጥ
const CardSelector: React.FC<{
  takenCards: number[];
  onSelect: (n: number) => void;
  selected: number | null;
}> = ({ takenCards, onSelect, selected }) => {
  const [page, setPage] = useState(0);
  const PER_PAGE = 80;
  const start = page * PER_PAGE + 1;
  const end = Math.min(start + PER_PAGE - 1, 400);

  return (
    <div className="flex flex-col h-full">
      <p className="text-slate-400 text-xs text-center mb-3">ካርድ ቁጥር ምረጥ (1-400)</p>
      <div className="grid grid-cols-8 gap-1.5 flex-1 overflow-y-auto">
        {Array.from({ length: end - start + 1 }, (_, i) => start + i).map(n => {
          const taken = takenCards.includes(n);
          const isSelected = selected === n;
          return (
            <button
              key={n}
              disabled={taken}
              onClick={() => onSelect(n)}
              className={`
                h-9 rounded-lg text-xs font-bold transition-all
                ${isSelected
                  ? 'bg-indigo-500 text-white scale-110 shadow-lg shadow-indigo-500/40'
                  : taken
                  ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                  : 'bg-slate-700 text-slate-200 hover:bg-slate-600 active:scale-95'}
              `}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className="flex gap-2 mt-3">
        <button
          onClick={() => setPage(p => Math.max(0, p - 1))}
          disabled={page === 0}
          className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-bold disabled:opacity-30"
        >
          ← ቀዳሚ
        </button>
        <span className="flex items-center text-xs text-slate-500 px-2">
          {start}-{end}
        </span>
        <button
          onClick={() => setPage(p => Math.min(4, p + 1))}
          disabled={page === 4}
          className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-bold disabled:opacity-30"
        >
          ቀጣይ →
        </button>
      </div>
    </div>
  );
};

// Win overlay
const WinOverlay: React.FC<{
  pattern: string;
  prize: number;
  onContinue: () => void;
}> = ({ pattern, prize, onContinue }) => (
  <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
    <div className="bg-gradient-to-b from-yellow-500 to-orange-600 rounded-3xl p-8 text-center shadow-2xl max-w-xs w-full">
      <div className="text-6xl mb-4">🎉</div>
      <h2 className="text-white font-black text-3xl mb-1">ቢንጎ!</h2>
      <p className="text-white/80 text-sm mb-4">{pattern} — አሸንፈሃል!</p>
      <div className="bg-white/20 rounded-2xl p-4 mb-6">
        <p className="text-white/70 text-xs">ሽልማት</p>
        <p className="text-white font-black text-4xl">{prize.toLocaleString()}</p>
        <p className="text-white font-bold text-sm">ETB</p>
      </div>
      <button
        onClick={onContinue}
        className="w-full bg-white text-orange-600 font-black py-3 rounded-2xl text-base active:scale-95 transition-all"
      >
        ✅ ቀጣይ ጨዋታ
      </button>
    </div>
  </div>
);

const GameView: React.FC<GameViewProps> = ({
  stakeAmount, userId, balance, onBack, onWin, haptic
}) => {
  const [status, setStatus] = useState<GameStatus>('selecting');
  const [selectedCard, setSelectedCard] = useState<number | null>(null);
  const [takenCards] = useState<number[]>([]);
  const [markedNumbers, setMarkedNumbers] = useState<number[]>([]);
  const [calledNumbers, setCalledNumbers] = useState<number[]>([]);
  const [currentCall, setCurrentCall] = useState<number | null>(null);
  const [countdown, setCountdown] = useState(30);
  const [isAuto, setIsAuto] = useState(false);
  const [winData, setWinData] = useState<{ pattern: string; prize: number } | null>(null);
  const [playersCount] = useState(Math.floor(Math.random() * 8) + 3);

  const calledRef = useRef<number[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();
  const countdownRef = useRef<ReturnType<typeof setInterval>>();

  const prize = calculatePrize(stakeAmount, playersCount);
  const matrix = selectedCard ? generateCard(selectedCard) : null;
  const bingoStatus = matrix ? checkBingo(matrix, calledNumbers) : null;
  const distance = matrix ? distanceToBingo(matrix, calledNumbers) : 5;

  // Countdown before game
  useEffect(() => {
    if (status !== 'countdown') return;
    countdownRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          clearInterval(countdownRef.current);
          setStatus('playing');
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(countdownRef.current);
  }, [status]);

  // Call numbers every 3 seconds
  useEffect(() => {
    if (status !== 'playing') return;

    const allNumbers = Array.from({ length: 75 }, (_, i) => i + 1);
    const remaining = allNumbers.filter(n => !calledRef.current.includes(n));

    if (remaining.length === 0) {
      setStatus('lost');
      return;
    }

    intervalRef.current = setInterval(() => {
      const pool = allNumbers.filter(n => !calledRef.current.includes(n));
      if (pool.length === 0) {
        clearInterval(intervalRef.current);
        setStatus('lost');
        return;
      }

      const pick = pool[Math.floor(Math.random() * pool.length)];
      calledRef.current = [...calledRef.current, pick];
      setCalledNumbers([...calledRef.current]);
      setCurrentCall(pick);
      haptic('light');

      // Auto-mark
      if (isAuto) {
        setMarkedNumbers(prev => {
          if (!prev.includes(pick)) return [...prev, pick];
          return prev;
        });
      }
    }, 3000);

    return () => clearInterval(intervalRef.current);
  }, [status, isAuto, haptic]);

  // Check win
  useEffect(() => {
    if (!matrix || status !== 'playing') return;
    const allMarked = [...markedNumbers, ...calledNumbers.filter(() => isAuto)];
    const result = checkBingo(matrix, isAuto ? calledNumbers : markedNumbers);
    if (result.win && result.pattern) {
      clearInterval(intervalRef.current);
      haptic('success');
      setWinData({ pattern: result.pattern, prize });
      setStatus('won');
      onWin(prize);
    }
  }, [markedNumbers, calledNumbers, matrix, isAuto, prize, status, haptic, onWin]);

  const handleMark = useCallback((num: number) => {
    haptic('medium');
    setMarkedNumbers(prev =>
      prev.includes(num) ? prev.filter(n => n !== num) : [...prev, num]
    );
  }, [haptic]);

  const handleConfirmCard = () => {
    if (!selectedCard) return;
    haptic('medium');
    setStatus('countdown');
    setCountdown(30);
  };

  const bingoResult = matrix ? checkBingo(matrix, isAuto ? calledNumbers : markedNumbers) : null;

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 pb-4">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-3 bg-slate-900 border-b border-slate-800">
        <button
          onClick={onBack}
          disabled={status === 'playing'}
          className="p-2 rounded-xl bg-slate-800 text-slate-300 disabled:opacity-30"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-white font-black">{stakeAmount} ETB</span>
            <span className="text-xs text-slate-400">ስቴክ</span>
            {status === 'playing' && (
              <span className="bg-emerald-500/20 text-emerald-400 text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
                ● LIVE
              </span>
            )}
          </div>
          <p className="text-slate-500 text-xs">🏆 {prize.toLocaleString()} ETB ሽልማት • {playersCount} ተጫዋቾች</p>
        </div>
        {status === 'playing' && (
          <button
            onClick={() => setIsAuto(!isAuto)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              isAuto ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {isAuto ? '🤖 AUTO' : '✋ MANUAL'}
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 px-4 pt-4 flex flex-col gap-4">

        {/* Card Selection */}
        {status === 'selecting' && (
          <div className="flex flex-col gap-4 flex-1">
            <CardSelector
              takenCards={takenCards}
              onSelect={setSelectedCard}
              selected={selectedCard}
            />
            {selectedCard && (
              <div>
                <p className="text-slate-400 text-xs text-center mb-2">ቅድመ ዕይታ - ካርድ #{selectedCard}</p>
                <BingoCard
                  cardNumber={selectedCard}
                  calledNumbers={[]}
                  markedNumbers={[]}
                  onMark={() => {}}
                  winningIndices={[]}
                  isAuto={false}
                />
                <button
                  onClick={handleConfirmCard}
                  className="w-full mt-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-black py-4 rounded-2xl text-base active:scale-95 transition-all shadow-xl shadow-indigo-500/30"
                >
                  ✅ ካርድ #{selectedCard} ምረጥ
                </button>
              </div>
            )}
          </div>
        )}

        {/* Countdown */}
        {status === 'countdown' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6">
            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-indigo-600 to-purple-700 flex flex-col items-center justify-center shadow-2xl">
              <span className="text-white text-xs font-bold mb-1">ጀምሮ</span>
              <span className="text-white font-black text-5xl">{countdown}</span>
            </div>
            <p className="text-slate-400 text-sm">ጨዋታ ሲጀምር ዝጉ...</p>
            <div className="w-full max-w-xs">
              <p className="text-slate-500 text-xs text-center mb-2">ካርድ #{selectedCard}</p>
              <BingoCard
                cardNumber={selectedCard!}
                calledNumbers={[]}
                markedNumbers={[]}
                onMark={() => {}}
                winningIndices={[]}
                isAuto={false}
              />
            </div>
          </div>
        )}

        {/* Playing */}
        {(status === 'playing' || status === 'won') && selectedCard && (
          <>
            {/* Proximity indicator */}
            {distance <= 2 && status === 'playing' && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-3 text-center">
                <span className="text-yellow-400 font-black text-sm animate-pulse">
                  {distance === 0 ? '🎯 ቢንጎ ጥራ!' : `⚡ ${distance} ቁጥር ቀሮሃል!`}
                </span>
              </div>
            )}

            {/* Called balls */}
            <CalledBalls calledNumbers={calledNumbers} currentCall={currentCall} />

            {/* Card */}
            <BingoCard
              cardNumber={selectedCard}
              calledNumbers={calledNumbers}
              markedNumbers={markedNumbers}
              onMark={handleMark}
              winningIndices={bingoResult?.winningIndices || []}
              isAuto={isAuto}
            />
          </>
        )}

        {/* Lost */}
        {status === 'lost' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
            <div className="text-5xl">😔</div>
            <h2 className="text-white font-black text-2xl">ዛሬ አልሆነም</h2>
            <p className="text-slate-400 text-sm">ቢንጎ ሳትጠራ 75 ቁጥሮች ወጡ</p>
            <button
              onClick={onBack}
              className="flex items-center gap-2 bg-indigo-600 text-white font-bold px-6 py-3 rounded-2xl active:scale-95 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              እንደገና ሞከር
            </button>
          </div>
        )}
      </div>

      {/* Win Overlay */}
      {status === 'won' && winData && (
        <WinOverlay
          pattern={winData.pattern}
          prize={winData.prize}
          onContinue={onBack}
        />
      )}
    </div>
  );
};

export default GameView;
