import React from 'react';
import { Wallet, RefreshCw, Zap, Users } from 'lucide-react';
import { STAKE_OPTIONS, calculatePrize } from '../utils/bingo';

interface GamesViewProps {
  balance: number;
  onPlay: (stakeAmount: number) => void;
  userName: string;
}

const STAKE_META: Record<number, { label: string; color: string; icon: string; min: number }> = {
  10:  { label: 'ጀማሪ', color: 'from-emerald-600 to-teal-700', icon: '🌱', min: 2 },
  50:  { label: 'መካከለኛ', color: 'from-blue-600 to-indigo-700', icon: '⚡', min: 2 },
  100: { label: 'ከፍተኛ', color: 'from-purple-600 to-violet-700', icon: '🔥', min: 2 },
  500: { label: 'ፕሪሚየም', color: 'from-yellow-500 to-orange-600', icon: '👑', min: 2 },
};

const mockPlayers: Record<number, number> = { 10: 8, 50: 5, 100: 3, 500: 1 };

const GamesView: React.FC<GamesViewProps> = ({ balance, onPlay, userName }) => {
  return (
    <div className="flex flex-col min-h-screen bg-slate-950 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-b from-slate-900 to-slate-950 px-4 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-slate-400 text-xs font-medium">እንኳን ደህና መጡ</p>
            <h1 className="text-white font-black text-lg">{userName} 👋</h1>
          </div>
          <div className="bg-slate-800 rounded-2xl px-4 py-2 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-yellow-400" />
            <span className="text-white font-black text-sm">{balance.toLocaleString()} <span className="text-yellow-400">ETB</span></span>
          </div>
        </div>

        {/* Banner */}
        <div className="bg-gradient-to-r from-indigo-900 to-purple-900 rounded-2xl p-4 border border-indigo-700/50">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-400 text-xs font-black uppercase tracking-wider">ቢንጎ ጨዋታ</span>
          </div>
          <p className="text-white font-bold text-sm">ቁጥር ምረጥ • ካርድ ያዝ • ቢንጎ ጥራ!</p>
          <p className="text-slate-300 text-xs mt-1">እያንዳንዱ ዙር ምርጥ ሽልማት</p>
        </div>
      </div>

      {/* Stakes */}
      <div className="px-4 mt-2">
        <h2 className="text-slate-400 text-xs font-black uppercase tracking-widest mb-3">ስቴክ ምረጥ</h2>
        <div className="flex flex-col gap-3">
          {STAKE_OPTIONS.map(amount => {
            const meta = STAKE_META[amount];
            const players = mockPlayers[amount];
            const prize = calculatePrize(amount, players);
            const canPlay = balance >= amount;

            return (
              <button
                key={amount}
                onClick={() => canPlay && onPlay(amount)}
                disabled={!canPlay}
                className={`
                  relative rounded-2xl overflow-hidden border transition-all duration-150 active:scale-[0.98]
                  ${canPlay
                    ? 'border-white/10 shadow-lg active:shadow-sm'
                    : 'border-slate-800 opacity-50 cursor-not-allowed'}
                `}
              >
                <div className={`bg-gradient-to-r ${meta.color} p-4`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{meta.icon}</span>
                      <div className="text-left">
                        <div className="flex items-center gap-2">
                          <span className="text-white font-black text-lg">{amount} ETB</span>
                          <span className="bg-white/20 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                            {meta.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <Users className="w-3 h-3 text-white/70" />
                          <span className="text-white/70 text-xs">{players} ተጫዋቾች</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-white/70 text-xs">ሽልማት</p>
                      <p className="text-white font-black text-base">{prize.toLocaleString()}</p>
                      <p className="text-white/70 text-xs">ETB</p>
                    </div>
                  </div>
                </div>
                {!canPlay && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                    <span className="text-white text-xs font-bold bg-black/60 px-3 py-1 rounded-full">
                      💸 በቂ ብር የለም
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default GamesView;
