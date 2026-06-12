/**
 * API - Server ጋር ለመገናኘት utility functions
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

async function request(path: string, options?: RequestInit) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Network error' }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  auth: (initData: string, user: object) =>
    request('/api/auth', {
      method: 'POST',
      body: JSON.stringify({ initData, user })
    }),

  getBalance: (userId: number) =>
    request(`/api/user/${userId}/balance`),

  joinGame: (userId: number, stakeAmount: number, cardNumber: number) =>
    request('/api/game/join', {
      method: 'POST',
      body: JSON.stringify({ userId, stakeAmount, cardNumber })
    }),

  claimWin: (gameId: number, userId: number, cardNumber: number, pattern: string, prizeAmount: number) =>
    request('/api/game/claim-win', {
      method: 'POST',
      body: JSON.stringify({ gameId, userId, cardNumber, pattern, prizeAmount })
    }),

  getLeaderboard: () =>
    request('/api/leaderboard'),
};
