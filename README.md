# 🎯 StakePlay Bingo Bot

Telegram Mini App ቢንጎ ጨዋታ - ሙሉ ምሪት

---

## 📁 የፕሮጀክቱ አቀማመጥ

```
bingo-bot/
├── bot/          ← Telegram Bot (commands, buttons)
│   └── index.js
├── server/       ← API Server (user, balance, games)
│   └── index.js
├── frontend/     ← React Mini App (ጨዋታ UI)
│   └── src/
│       ├── App.tsx
│       ├── hooks/useTelegram.ts
│       ├── utils/bingo.ts, api.ts
│       ├── components/BingoCard.tsx, CalledBalls.tsx
│       └── pages/GamesView.tsx, GameView.tsx, RankingView.tsx
├── .env.example
└── README.md
```

---

## 🚀 ደረጃ 1 - Node.js Install

https://nodejs.org ሄደህ Node.js LTS አውርድ

ተጨምሯል እርግጠኛ ለመሆን:
```bash
node --version   # v18+ መሆን አለበት
npm --version
```

---

## 🤖 ደረጃ 2 - Telegram Bot ፍጠር

1. Telegram ከፍ → **@BotFather** ፈልግ
2. `/newbot` ላክ
3. ስም ሰጥ: `StakePlay Bingo`
4. Username: `stakeplay_bingo_bot` (unique መሆን አለበት)
5. **Bot Token** ቀዳ → ይህን ቁጥር ጠብቅ!

---

## ⚙️ ደረጃ 3 - .env ፋይል አዘጋጅ

```bash
# bingo-bot/ ፎልደር ውስጥ
cp .env.example .env
```

`.env` ፋይሉን ክፈት እና ይህን ቀይር:
```
BOT_TOKEN=ከ BotFather የወሰደኸው token ይህን ነው
MINI_APP_URL=https://your-app.vercel.app   # ደቄ deploy ካደረኸው
PORT=3001
```

---

## 📦 ደረጃ 4 - Dependencies Install

```bash
# Terminal ከፍ - bingo-bot/ ፎልደር ውስጥ ሁን

# Bot
cd bot && npm install && cd ..

# Server
cd server && npm install && cd ..

# Frontend
cd frontend && npm install && cd ..
```

---

## ▶️ ደረጃ 5 - ሙከራ ጀምር (Local)

**3 Terminal ከፍ:**

```bash
# Terminal 1 - Bot
cd bingo-bot/bot
node index.js

# Terminal 2 - Server
cd bingo-bot/server
node index.js

# Terminal 3 - Frontend
cd bingo-bot/frontend
npm run dev
```

Browser ላይ: http://localhost:3000

---

## 🌐 ደረጃ 6 - Vercel ላይ Deploy (ነፃ)

### Frontend Deploy:
```bash
npm install -g vercel
cd frontend
vercel

# ጥያቄዎቹን አናምን:
# Framework: Vite
# Root: ./frontend
```

URL ያገኛሉ: `https://your-app-name.vercel.app`

### Server Deploy (Railway):
1. https://railway.app ሄድ
2. "New Project" → "Deploy from GitHub"
3. server/ ፎልደር ምረጥ
4. Environment variables ጨምር (BOT_TOKEN etc.)

---

## 🔗 ደረጃ 7 - Mini App ከ BotFather ጋር ያያዝ

BotFather ላይ:
```
/mybots → ቦትህ ምረጥ → Bot Settings → Menu Button
→ URL: https://your-app.vercel.app
```

---

## 📱 ደረጃ 8 - ሙከራ

Telegram ላይ ቦትህ ሄድ → `/start` ላክ → "🎮 ጨዋታ ጀምር" ቁልፍ ጫን!

---

## 🔧 ዋና ፋይሎች ምን እያደረጉ ናቸው

| ፋይል | ሥራ |
|------|-----|
| `bot/index.js` | /start, /play commands; ቁልፍ አቀናባሪ |
| `server/index.js` | User ምዝገባ, ብር አስተዳደር, ሽልማት |
| `frontend/src/App.tsx` | ዋናው UI routing |
| `frontend/src/utils/bingo.ts` | ካርድ ማመንጫ, ቢንጎ checker |
| `frontend/src/hooks/useTelegram.ts` | Telegram user data, haptic |
| `frontend/src/pages/GameView.tsx` | ዋናው ጨዋታ (ካርድ, ቁጥር ጥሪ) |

---

## ❓ ችግሮች

**Bot ሰ respond አያደርግም?**
→ BOT_TOKEN ትክክለኛ ነው? `.env` ፋይል አለ?

**Frontend አይከፈትም?**
→ `npm install` ሠርቷል? `npm run dev` ይጀምር

**Server error?**
→ PORT 3001 ተጠቅሟል? ሌላ app ተዘጋጅቷል?
