import React, { useState, useEffect } from 'react';
import { Gamepad2, Trophy, Wallet } from 'lucide-react';
import GamesView from './pages/GamesView';
import GameView from './pages/GameView';
import RankingView from './pages/RankingView';
import { useTelegram } from './hooks/useTelegram';
import { api } from './utils/api';

type Tab = 'games' | 'ranking';
type AppView = Tab | 'game';

export default function App() {
  const { user, haptic, initData } = useTelegram();
  const [view, setView] = useState<AppView>('games');
  const [activeTab, setActiveTab] = useState<Tab>('games');
  const [balance, setBalance] = useState(1000);
  const [currentStake, setCurrentStake] = useState(10);
  const [loading, setLoading] = useState(true);

  // Auth with server on load
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api.auth(initData, user)
      .then(data => {
        if (data.user?.balance !== undefined) {
          setBalance(data.user.balance);
        }
      })
      .catch(err => console.log('Server offline, using local state:', err))
      .finally(() => setLoading(false));
  }, [user, initData]);

  const handlePlay = (stakeAmount: number) => {
    haptic('medium');
    setCurrentStake(stakeAmount);
    setView('game');
  };

  const handleBack = () => {
    haptic('light');
    setView(activeTab);
  };

  const handleWin = (prize: number) => {
    setBalance(prev => prev + prize);
    // Notify server
    if (user) {
      // api.claimWin would go here with gameId
    }
  };

  const handleTabChange = (tab: Tab) => {
    haptic('light');
    setActiveTab(tab);
    setView(tab);
  };

  if (loading && !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center animate-pulse">
            <span className="text-3xl">🎯</span>
          </div>
          <p className="text-slate-400 text-sm">በመጫን ላይ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 max-w-md mx-auto relative">

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        {view === 'games' && (
          <GamesView
            balance={balance}
            onPlay={handlePlay}
            userName={user?.first_name || 'ተጫዋች'}
          />
        )}
        {view === 'ranking' && <RankingView />}
        {view === 'game' && (
          <GameView
            stakeAmount={currentStake}
            userId={user?.id || 99999}
            balance={balance}
            onBack={handleBack}
            onWin={handleWin}
            haptic={haptic}
          />
        )}
      </div>

      {/* Bottom Navigation - game ላይ ሲሆን ይደበቃል */}
      {view !== 'game' && (
        <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-slate-900 border-t border-slate-800 py-2 px-6 flex justify-around items-center z-40 shadow-2xl">
          <button
            onClick={() => handleTabChange('games')}
            className={`flex flex-col items-center gap-1 px-6 py-1 rounded-xl transition-all ${
              activeTab === 'games' ? 'text-indigo-400' : 'text-slate-500'
            }`}
          >
            <Gamepad2 className={`w-6 h-6 ${activeTab === 'games' ? 'fill-indigo-900' : ''}`} />
            <span className="text-[10px] font-black uppercase tracking-tighter">ጨዋታዎች</span>
          </button>

          {/* Balance badge */}
          <div className="flex flex-col items-center">
            <div className="bg-slate-800 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-yellow-400" />
              <span className="text-yellow-400 font-black text-xs">{balance.toLocaleString()}</span>
            </div>
            <span className="text-[9px] text-slate-600 font-bold mt-0.5">ETB</span>
          </div>

          <button
            onClick={() => handleTabChange('ranking')}
            className={`flex flex-col items-center gap-1 px-6 py-1 rounded-xl transition-all ${
              activeTab === 'ranking' ? 'text-yellow-400' : 'text-slate-500'
            }`}
          >
            <Trophy className={`w-6 h-6 ${activeTab === 'ranking' ? 'fill-yellow-900' : ''}`} />
            <span className="text-[10px] font-black uppercase tracking-tighter">ደረጃ</span>
          </button>
        </nav>
      )}
    </div>
  );
}
