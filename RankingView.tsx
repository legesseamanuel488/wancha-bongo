import React, { useEffect, useState } from 'react';
import { Trophy, Crown, Medal } from 'lucide-react';
import { api } from '../utils/api';

interface Player {
  rank: number;
  firstName: string;
  username: string;
  totalEarnings: number;
  totalWins: number;
  gamesPlayed: number;
}

// Mock data ሲሠራ
const MOCK_PLAYERS: Player[] = [
  { rank: 1, firstName: 'አበበ', username: 'abebe_k', totalEarnings: 12500, totalWins: 8, gamesPlayed: 15 },
  { rank: 2, firstName: 'ትግስት', username: 'tigist_m', totalEarnings: 9200, totalWins: 6, gamesPlayed: 12 },
  { rank: 3, firstName: 'ዳዊት', username: 'dawit_h', totalEarnings: 7800, totalWins: 5, gamesPlayed: 11 },
  { rank: 4, firstName: 'ሰላምአዊት', username: 'selam_b', totalEarnings: 5100, totalWins: 4, gamesPlayed: 10 },
  { rank: 5, firstName: 'ዮናስ', username: 'yonas_t', totalEarnings: 3900, totalWins: 3, gamesPlayed: 8 },
  { rank: 6, firstName: 'ህይወት', username: 'hiwot_g', totalEarnings: 2800, totalWins: 2, gamesPlayed: 7 },
  { rank: 7, firstName: 'ቤርሃነ', username: 'berhane_a', totalEarnings: 1950, totalWins: 2, gamesPlayed: 6 },
];

const RankIcon: React.FC<{ rank: number }> = ({ rank }) => {
  if (rank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
  if (rank === 2) return <Medal className="w-5 h-5 text-slate-300" />;
  if (rank === 3) return <Medal className="w-5 h-5 text-orange-400" />;
  return <span className="w-5 text-center text-slate-500 font-bold text-sm">{rank}</span>;
};

const RankingView: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>(MOCK_PLAYERS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.getLeaderboard()
      .then(data => {
        if (data.leaderboard?.length > 0) {
          setPlayers(data.leaderboard);
        }
      })
      .catch(() => {}) // fallback to mock
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-b from-slate-900 to-slate-950 px-4 pt-6 pb-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center shadow-lg">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-white font-black text-xl">ደረጃ ዝርዝር</h1>
            <p className="text-slate-400 text-xs">ምርጥ ተጫዋቾች</p>
          </div>
        </div>

        {/* Top 3 podium */}
        {players.length >= 3 && (
          <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 rounded-2xl p-4 border border-slate-700/50 mb-2">
            <div className="flex items-end justify-center gap-3">
              {/* 2nd */}
              <div className="flex flex-col items-center flex-1">
                <div className="w-12 h-12 rounded-full bg-slate-600 flex items-center justify-center text-lg font-black text-white mb-1">
                  {players[1]?.firstName?.[0]}
                </div>
                <p className="text-slate-300 text-xs font-bold text-center truncate w-full">{players[1]?.firstName}</p>
                <div className="bg-slate-600 w-full h-16 rounded-t-xl mt-2 flex items-center justify-center">
                  <Medal className="w-6 h-6 text-slate-300" />
                </div>
              </div>
              {/* 1st */}
              <div className="flex flex-col items-center flex-1">
                <Crown className="w-5 h-5 text-yellow-400 mb-1" />
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-xl font-black text-white shadow-lg shadow-yellow-500/30">
                  {players[0]?.firstName?.[0]}
                </div>
                <p className="text-white text-xs font-black text-center truncate w-full">{players[0]?.firstName}</p>
                <div className="bg-gradient-to-b from-yellow-500 to-orange-600 w-full h-24 rounded-t-xl mt-2 flex items-center justify-center">
                  <Trophy className="w-7 h-7 text-white" />
                </div>
              </div>
              {/* 3rd */}
              <div className="flex flex-col items-center flex-1">
                <div className="w-12 h-12 rounded-full bg-orange-800/50 flex items-center justify-center text-lg font-black text-white mb-1">
                  {players[2]?.firstName?.[0]}
                </div>
                <p className="text-orange-300 text-xs font-bold text-center truncate w-full">{players[2]?.firstName}</p>
                <div className="bg-orange-800/60 w-full h-12 rounded-t-xl mt-2 flex items-center justify-center">
                  <Medal className="w-5 h-5 text-orange-400" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Full list */}
      <div className="px-4 flex flex-col gap-2">
        {players.map(p => (
          <div key={p.rank} className={`
            flex items-center gap-3 p-3 rounded-2xl border
            ${p.rank <= 3
              ? 'bg-gradient-to-r from-slate-800/80 to-slate-800/40 border-slate-700/60'
              : 'bg-slate-900/60 border-slate-800/40'}
          `}>
            <div className="w-7 flex justify-center">
              <RankIcon rank={p.rank} />
            </div>
            <div className="w-9 h-9 rounded-xl bg-slate-700 flex items-center justify-center text-sm font-black text-white">
              {p.firstName?.[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-bold text-sm truncate">{p.firstName}</p>
              <p className="text-slate-500 text-xs">{p.totalWins} አሸናፊ • {p.gamesPlayed} ጨዋታ</p>
            </div>
            <div className="text-right">
              <p className={`font-black text-sm ${p.rank === 1 ? 'text-yellow-400' : p.rank === 2 ? 'text-slate-300' : p.rank === 3 ? 'text-orange-400' : 'text-slate-400'}`}>
                {p.totalEarnings.toLocaleString()}
              </p>
              <p className="text-slate-600 text-xs">ETB</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RankingView;
