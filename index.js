/**
 * ===============================================
 * 🖥️ StakePlay Bingo - API Server
 * ===============================================
 * REST API: user auth, game state, leaderboard
 * MongoDB ጋር ይሠራል
 */

require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// =========================================================
// 📦 MongoDB Models
// =========================================================
const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.log('⚠️  MONGODB_URI አልተቀናበረም - in-memory mode ይሠራል');
      return;
    }
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB ተገናኘ');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
  }
};

// User Schema
const userSchema = new mongoose.Schema({
  telegramId: { type: Number, required: true, unique: true },
  firstName: String,
  lastName: String,
  username: String,
  balance: { type: Number, default: 1000 }, // ጀማሪ ብር 1000 ETB
  totalWins: { type: Number, default: 0 },
  totalEarnings: { type: Number, default: 0 },
  gamesPlayed: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const gameSchema = new mongoose.Schema({
  stakeAmount: Number,
  players: [{ 
    userId: Number, 
    cardNumber: Number,
    joinedAt: Date 
  }],
  calledNumbers: [Number],
  winner: { userId: Number, cardNumber: Number, pattern: String },
  status: { type: String, enum: ['waiting', 'playing', 'finished'], default: 'waiting' },
  startTime: Date,
  endTime: Date,
  prizeAmount: Number,
  createdAt: { type: Date, default: Date.now }
});

let User, Game;
try {
  User = mongoose.model('User', userSchema);
  Game = mongoose.model('Game', gameSchema);
} catch(e) {}

// =========================================================
// 🔐 Telegram Auth Validator
// =========================================================
function validateTelegramAuth(initData) {
  try {
    const urlParams = new URLSearchParams(initData);
    const hash = urlParams.get('hash');
    urlParams.delete('hash');
    
    const dataCheckString = Array.from(urlParams.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');

    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(process.env.BOT_TOKEN || '')
      .digest();

    const expectedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    return hash === expectedHash;
  } catch (e) {
    return false;
  }
}

// In-memory fallback (MongoDB ሳይኖር)
const inMemoryUsers = new Map();
const inMemoryGames = new Map();
let gameIdCounter = 1;

// =========================================================
// 🔑 POST /api/auth - Telegram User ማረጋገጫ
// =========================================================
app.post('/api/auth', (req, res) => {
  const { initData, user } = req.body;

  // Development mode: validation skip
  const isDev = process.env.NODE_ENV !== 'production';
  
  if (!isDev && initData && !validateTelegramAuth(initData)) {
    return res.status(401).json({ error: 'Invalid Telegram auth' });
  }

  const userId = user?.id || 12345;
  
  // In-memory user ፍጠር ወይም አምጣ
  if (!inMemoryUsers.has(userId)) {
    inMemoryUsers.set(userId, {
      telegramId: userId,
      firstName: user?.first_name || 'ተጫዋች',
      username: user?.username || 'player',
      balance: 1000,
      totalWins: 0,
      totalEarnings: 0,
      gamesPlayed: 0
    });
  }

  const userData = inMemoryUsers.get(userId);

  res.json({
    success: true,
    user: userData
  });
});

// =========================================================
// 💰 GET /api/user/:id/balance
// =========================================================
app.get('/api/user/:id/balance', (req, res) => {
  const userId = parseInt(req.params.id);
  const user = inMemoryUsers.get(userId);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({ balance: user.balance, userId });
});

// =========================================================
// 🎮 POST /api/game/join - ጨዋታ መቀላቀል
// =========================================================
app.post('/api/game/join', (req, res) => {
  const { userId, stakeAmount, cardNumber } = req.body;

  const user = inMemoryUsers.get(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  if (user.balance < stakeAmount) {
    return res.status(400).json({ error: 'በቂ ብር የለህም', balance: user.balance });
  }

  // ብር ቀንስ
  user.balance -= stakeAmount;
  user.gamesPlayed += 1;
  inMemoryUsers.set(userId, user);

  // ጨዋታ ፍጠር ወይም ያለ ጨዋታ ፈልግ
  let activeGame = null;
  for (const [id, game] of inMemoryGames) {
    if (game.stakeAmount === stakeAmount && game.status === 'waiting' && game.players.length < 20) {
      activeGame = { id, game };
      break;
    }
  }

  if (!activeGame) {
    const newGameId = gameIdCounter++;
    const newGame = {
      id: newGameId,
      stakeAmount,
      players: [],
      calledNumbers: [],
      status: 'waiting',
      startTime: null,
      createdAt: new Date()
    };
    inMemoryGames.set(newGameId, newGame);
    activeGame = { id: newGameId, game: newGame };
  }

  // ተጫዋቹን ጨምር
  activeGame.game.players.push({ userId, cardNumber, joinedAt: new Date() });
  inMemoryGames.set(activeGame.id, activeGame.game);

  res.json({
    success: true,
    gameId: activeGame.id,
    newBalance: user.balance,
    playersCount: activeGame.game.players.length
  });
});

// =========================================================
// 🏆 POST /api/game/claim-win - አሸናፊ
// =========================================================
app.post('/api/game/claim-win', (req, res) => {
  const { gameId, userId, cardNumber, pattern, prizeAmount } = req.body;

  const user = inMemoryUsers.get(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const game = inMemoryGames.get(gameId);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  
  if (game.winner) {
    return res.status(400).json({ error: 'ጨዋታ አልቋል', winner: game.winner });
  }

  // አሸናፊ ምዝገባ
  game.winner = { userId, cardNumber, pattern };
  game.status = 'finished';
  game.endTime = new Date();
  inMemoryGames.set(gameId, game);

  // ሽልማት ጨምር
  user.balance += prizeAmount;
  user.totalWins += 1;
  user.totalEarnings += prizeAmount;
  inMemoryUsers.set(userId, user);

  res.json({
    success: true,
    newBalance: user.balance,
    prizeAmount,
    message: `🎉 እንኳን ደስ አለህ! ${prizeAmount} ETB አሸንፈሃል!`
  });
});

// =========================================================
// 📊 GET /api/leaderboard - ደረጃ ዝርዝር
// =========================================================
app.get('/api/leaderboard', (req, res) => {
  const users = Array.from(inMemoryUsers.values())
    .sort((a, b) => b.totalEarnings - a.totalEarnings)
    .slice(0, 50)
    .map((u, i) => ({
      rank: i + 1,
      firstName: u.firstName,
      username: u.username,
      totalEarnings: u.totalEarnings,
      totalWins: u.totalWins,
      gamesPlayed: u.gamesPlayed
    }));

  res.json({ leaderboard: users });
});

// =========================================================
// ❤️ GET /api/health - Server ደህንነት ፈተና
// =========================================================
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    time: new Date().toISOString(),
    users: inMemoryUsers.size,
    games: inMemoryGames.size
  });
});

// =========================================================
// 🚀 Server Start
// =========================================================
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ Server ተጀምሯል: http://localhost:${PORT}`);
    console.log(`📊 Health: http://localhost:${PORT}/api/health`);
  });
});
