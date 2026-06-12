/**
 * useTelegram - Telegram Mini App SDK Hook
 * Telegram user data, theme, haptic feedback ያቀርባል
 */

import { useEffect, useState } from 'react';

interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
}

interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  close: () => void;
  initData: string;
  initDataUnsafe: { user?: TelegramUser };
  colorScheme: 'light' | 'dark';
  themeParams: Record<string, string>;
  HapticFeedback: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
  BackButton: {
    show: () => void;
    hide: () => void;
    onClick: (fn: () => void) => void;
  };
  MainButton: {
    text: string;
    show: () => void;
    hide: () => void;
    onClick: (fn: () => void) => void;
    setParams: (params: { text?: string; color?: string; is_active?: boolean }) => void;
  };
  sendData: (data: string) => void;
  isExpanded: boolean;
  viewportHeight: number;
}

declare global {
  interface Window {
    Telegram?: { WebApp: TelegramWebApp };
  }
}

export function useTelegram() {
  const tg = window.Telegram?.WebApp;
  const [user, setUser] = useState<TelegramUser | null>(null);

  useEffect(() => {
    if (tg) {
      tg.ready();
      tg.expand();
      const tgUser = tg.initDataUnsafe?.user;
      if (tgUser) {
        setUser(tgUser);
      } else {
        // Development fallback - Telegram ውጭ ሲሞከር
        setUser({
          id: 99999,
          first_name: 'ሙከራ',
          username: 'testuser'
        });
      }
    } else {
      // Browser dev fallback
      setUser({
        id: 99999,
        first_name: 'ሙከራ ተጫዋች',
        username: 'devuser'
      });
    }
  }, []);

  const haptic = (type: 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning') => {
    if (!tg?.HapticFeedback) return;
    if (type === 'success' || type === 'error' || type === 'warning') {
      tg.HapticFeedback.notificationOccurred(type);
    } else {
      tg.HapticFeedback.impactOccurred(type);
    }
  };

  const sendDataToBot = (data: object) => {
    tg?.sendData(JSON.stringify(data));
  };

  return {
    tg,
    user,
    haptic,
    sendDataToBot,
    initData: tg?.initData || '',
    isDark: tg?.colorScheme === 'dark' || true
  };
}
