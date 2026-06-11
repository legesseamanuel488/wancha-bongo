import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  RefreshCw, RotateCcw, Wallet, Trophy, Gamepad2, 
  ChevronRight, ChevronLeft, X, Phone, Crown, Medal,
  ArrowLeft, Volume2, Star, VolumeX, Lock
} from 'lucide-react';

interface Stake {
  id: number;
  amount: number;
  countdown: number;
  players: number;
  isCounting: boolean;
  isActiveGame: boolean;
  hasJoined: boolean;
}

type View = 'games' | 'ranking' | 'game';

interface WinnerDetails {
  winnerName: string;
  cardNumber: number;
  matrix: (number | string)[][];
  pattern: string;
  winningIndices: [number, number][];
  isMe: boolean;
}

interface WinnerData extends WinnerDetails {
  othersCount?: number;
  lastCalledNumber: number | null;
  allWinners?: WinnerDetails[];
}

interface BingoGameProps {
  wallet: number;
  setWallet: React.Dispatch<React.SetStateAction<number>>;
  currentStake: number;
  onBack: () => void;
  selectedNumbers: number[];
  setSelectedNumbers: React.Dispatch<React.SetStateAction<number[]>>;
  // Lifted Game States
  status: "Ready" | "Playing" | "Watching";
  setStatus: React.Dispatch<React.SetStateAction<"Ready" | "Playing" | "Watching">>;
  calledNumbers: number[];
  setCalledNumbers: React.Dispatch<React.SetStateAction<number[]>>;
  currentCall: number | null;
  setCurrentCall: React.Dispatch<React.SetStateAction<number | null>>;
  markedNumbers: number[];
  setMarkedNumbers: React.Dispatch<React.SetStateAction<number[]>>;
  takenNumbers: number[];
  setTakenNumbers: React.Dispatch<React.SetStateAction<number[]>>;
  isBanned: boolean;
  setIsBanned: React.Dispatch<React.SetStateAction<boolean>>;
  bannedCardNumbers: number[];
  setBannedCardNumbers: React.Dispatch<React.SetStateAction<number[]>>;
  winMessage: string;
  setWinMessage: React.Dispatch<React.SetStateAction<string>>;
  winnerData: WinnerData | null;
  setWinnerData: React.Dispatch<React.SetStateAction<WinnerData | null>>;
  countdown: number;
  setCountdown: React.Dispatch<React.SetStateAction<number>>;
  playersCount: number;
  prizeAmount: number;
  onReload: () => void;
}

// =========================================================
// 🔍 የዘር (Seed) መቆጣጠሪያ - እያንዳንዱ ቁጥር ሁልጊዜ የተለየ ካርድ እንዲሰጥ
// =========================================================
function seedRandom(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

// ከ1-400 ለተመረጠው እያንዳንዱ ቁጥር ቋሚ እና ልዩ 5x5 ካርድ ማመንጫ
function generateCardForNumber(boardNumber: number) {
  let currentSeed = boardNumber;

  const getUniqueNumbersFromRange = (min: number, max: number, count: number) => {
    const pool = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const result = [];
    
    for (let i = 0; i < count; i++) {
      const r = seedRandom(currentSeed++);
      const index = Math.floor(r * pool.length);
      result.push(pool.splice(index, 1)[0]);
    }
    return result;
  };

  const bRow = getUniqueNumbersFromRange(1, 15, 5);
  const iRow = getUniqueNumbersFromRange(16, 30, 5);
  const nRow = getUniqueNumbersFromRange(31, 45, 4); // 4 ቁጥሮች + 1 ኮከብ
  const gRow = getUniqueNumbersFromRange(46, 60, 5);
  const oRow = getUniqueNumbersFromRange(61, 75, 5);

  return [
    [bRow[0], iRow[0], nRow[0], gRow[0], oRow[0]],
    [bRow[1], iRow[1], nRow[1], gRow[1], oRow[1]],
    [bRow[2], iRow[2], "⭐",     gRow[2], oRow[2]], // መሃል ፍሪ ስፔስ
    [bRow[3], iRow[3], nRow[2], gRow[3], oRow[3]],
    [bRow[4], iRow[4], nRow[3], gRow[4], oRow[4]]
  ];
}

// 🏆 ቢንጎ ማሸነፊያ / መታገጃ ማረጋገጫ (Checker)
function checkBingoStatus(matrix: (number | string)[][], calledNumbers: number[]): { win: boolean; pattern: string | null; winningIndices: [number, number][] } {
  const isMarked = (val: number | string) => val === "⭐" || (typeof val === 'number' && calledNumbers.includes(val));

  // አግድም (Rows)
  for (let r = 0; r < 5; r++) {
    if (matrix[r].every(isMarked)) {
      return { win: true, pattern: `Row ${r + 1}`, winningIndices: [[r, 0], [r, 1], [r, 2], [r, 3], [r, 4]] };
    }
  }
  // ወደታች (Columns)
  for (let c = 0; c < 5; c++) {
    let colWin = true;
    for (let r = 0; r < 5; r++) {
      if (!isMarked(matrix[r][c])) { colWin = false; break; }
    }
    if (colWin) {
      return { win: true, pattern: `Column ${c + 1}`, winningIndices: [[0, c], [1, c], [2, c], [3, c], [4, c]] };
    }
  }
  // ሰያፍ ከግራ ወደ ቀኝ (\)
  if ([0, 1, 2, 3, 4].every(i => isMarked(matrix[i][i]))) {
    return { win: true, pattern: "Diagonal \\", winningIndices: [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4]] };
  }
  // ሰያፍ ከቀኝ ወደ ግራ (/)
  if ([0, 1, 2, 3, 4].every(i => isMarked(matrix[i][4 - i]))) {
    return { win: true, pattern: "Diagonal /", winningIndices: [[0, 4], [1, 3], [2, 2], [3, 1], [4, 0]] };
  }
  // አራቱ ማዕዘናት (4 Corners)
  if ([matrix[0][0], matrix[0][4], matrix[4][0], matrix[4][4]].every(isMarked)) {
    return { win: true, pattern: "4 Corners", winningIndices: [[0, 0], [0, 4], [4, 0], [4, 4]] };
  }

  return { win: false, pattern: null, winningIndices: [] };
}

// 📐 ቢንጎ ለመድረስ ስንት ቁጥር እንደሚቀረው የሚያሰላ (One-away detector)
function getMinNumbersMissing(matrix: (number | string)[][], calledNumbers: number[]): number {
  const isMarked = (val: number | string) => val === "⭐" || (typeof val === 'number' && calledNumbers.includes(val));
  let minMissing = 5;

  // አግድም (Rows)
  for (let r = 0; r < 5; r++) {
    const missing = matrix[r].filter(cell => !isMarked(cell)).length;
    if (missing < minMissing) minMissing = missing;
  }
  // ወደታች (Columns)
  for (let c = 0; c < 5; c++) {
    let missing = 0;
    for (let r = 0; r < 5; r++) {
      if (!isMarked(matrix[r][c])) missing++;
    }
    if (missing < minMissing) minMissing = missing;
  }
  // ሰያፍ ከግራ ወደ ቀኝ (\)
  const diag1Missing = [0, 1, 2, 3, 4].filter(i => !isMarked(matrix[i][i])).length;
  if (diag1Missing < minMissing) minMissing = diag1Missing;

  // ሰያፍ ከቀኝ ወደ ግራ (/)
  const diag2Missing = [0, 1, 2, 3, 4].filter(i => !isMarked(matrix[i][4 - i])).length;
  if (diag2Missing < minMissing) minMissing = diag2Missing;

  // አራቱ ማዕዘናት (4 Corners)
  const corners = [matrix[0][0], matrix[0][4], matrix[4][0], matrix[4][4]];
  const cornersMissing = corners.filter(cell => !isMarked(cell)).length;
  if (cornersMissing < minMissing) minMissing = cornersMissing;

  return minMissing;
}

// =========================================================
// 🎴 CardDisplay - የነጠላ ካርድ ማሳያ ኮምፖነንት
// =========================================================
interface CardDisplayProps {
  cardNumber: number;
  calledNumbers: number[];
  markedNumbers: number[];
  setMarkedNumbers: React.Dispatch<React.SetStateAction<number[]>>;
  isAuto: boolean;
  isSmall?: boolean;
  isBanned?: boolean;
  bannedCardNumbers?: number[];
  playSfx?: (type: 'call' | 'mark' | 'unmark' | 'error' | 'success') => void;
}

const CardDisplay: React.FC<CardDisplayProps> = ({ cardNumber, calledNumbers, markedNumbers, setMarkedNumbers, isAuto, isSmall, isBanned, bannedCardNumbers = [], playSfx }) => {
  const matrix = generateCardForNumber(cardNumber);
  const isThisCardBanned = isBanned || bannedCardNumbers.includes(cardNumber);
  
  return (
    <div className={`bg-white rounded-xl border-2 shadow-md flex flex-col transition-all relative
      ${isThisCardBanned ? 'border-red-200 grayscale-[0.8] opacity-50' : 'border-slate-200'}
      ${isSmall ? 'p-1 gap-0.5 ring-1 ring-blue-50' : 'p-2 gap-1 ring-2 ring-blue-50/50'}
    `}>
      {isThisCardBanned && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/20 backdrop-blur-[1px] rounded-xl pointer-events-none">
          <div className="bg-red-600 text-white font-black px-3 py-1 rounded-full text-[12px] shadow-lg rotate-12 border-2 border-white uppercase tracking-widest">LOCKED</div>
        </div>
      )}
      {/* የካርድ ራስጌ ፊደላት */}
      <div className="grid grid-cols-5 gap-1 w-full shrink-0">
        <div className={`bg-[#ef4444] text-white font-black text-center rounded-sm shadow-sm ${isSmall ? 'py-0 text-[8px]' : 'py-0.5 text-[10px]'}`}>B</div>
        <div className={`bg-[#3b82f6] text-white font-black text-center rounded-sm shadow-sm ${isSmall ? 'py-0 text-[8px]' : 'py-0.5 text-[10px]'}`}>I</div>
        <div className={`bg-[#22c55e] text-white font-black text-center rounded-sm shadow-sm ${isSmall ? 'py-0 text-[8px]' : 'py-0.5 text-[10px]'}`}>N</div>
        <div className={`bg-[#eab308] text-white font-black text-center rounded-sm shadow-sm ${isSmall ? 'py-0 text-[8px]' : 'py-0.5 text-[10px]'}`}>G</div>
        <div className={`bg-[#6366f1] text-white font-black text-center rounded-sm shadow-sm ${isSmall ? 'py-0 text-[8px]' : 'py-0.5 text-[10px]'}`}>O</div>
      </div>

      <div className="grid grid-cols-5 gap-1 w-full">
        {matrix.flat().map((cell, idx) => {
          const isCalled = typeof cell === 'number' && calledNumbers.includes(cell);
          const isMarked = !isThisCardBanned && (cell === "⭐" || (typeof cell === 'number' && markedNumbers.includes(cell)));
          
          return (
            <button 
              key={`${cardNumber}-${idx}`} 
              disabled={isAuto || isThisCardBanned || typeof cell === 'string'}
              onClick={() => {
                if (typeof cell === 'number' && !isThisCardBanned) {
                  const alreadyMarked = markedNumbers.includes(cell);
                  if (alreadyMarked) {
                    setMarkedNumbers(prev => prev.filter(n => n !== cell));
                    playSfx?.('unmark');
                  } else {
                    setMarkedNumbers(prev => [...prev, cell]);
                    playSfx?.('mark');
                  }
                }
              }}
              className={`aspect-square flex items-center justify-center font-black rounded-sm border border-slate-100 transition-all
                ${isSmall ? 'text-[10px]' : 'text-[13px]'}
                ${(cell === "⭐" && !isThisCardBanned) ? 'bg-emerald-500 text-white' : 
                  isMarked ? 'bg-emerald-500 text-white shadow-inner scale-105 z-10' :
                  (isCalled && isAuto) ? 'bg-blue-50 text-[#1d64f2] border-blue-200 ring-1 ring-blue-100' :
                  'bg-white text-slate-800 hover:bg-slate-50'}`}
            >
              {cell === '⭐' ? <Star className={isSmall ? "w-2.5 h-2.5" : "w-4 h-4"} fill="white" /> : cell}
            </button>
          );
        })}
      </div>
      <div className={`mt-0.5 pt-0.5 border-t border-slate-100 flex justify-between items-center px-1 font-black text-slate-400 ${isSmall ? 'text-[7px]' : 'text-[9px]'} tracking-widest`}>
        <span>BINGO</span>
        <span className="text-blue-400">#{cardNumber}</span>
      </div>
    </div>
  );
};

const BingoGame = ({ 
  wallet, setWallet, currentStake, onBack, selectedNumbers, setSelectedNumbers,
  status, setStatus, calledNumbers, setCalledNumbers, currentCall, setCurrentCall,
  markedNumbers, setMarkedNumbers, takenNumbers, setTakenNumbers, isBanned, setIsBanned, 
  bannedCardNumbers, setBannedCardNumbers,
  winMessage, setWinMessage, winnerData, setWinnerData, countdown, setCountdown, playersCount, prizeAmount, onReload
}: BingoGameProps) => {
  // --- ስቴቶች (States) ---
  const [isMuted, setIsMuted] = useState(true);

  const [toastMessage, setToastMessage] = useState(""); // የቶስት መልዕክት
  const totalNumbers = Array.from({ length: 400 }, (_, i) => i + 1);
  const [isAuto, setIsAuto] = useState(false); // አውቶማቲክ ማርክ የሚያደርግ
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voicesLoaded, setVoicesLoaded] = useState(false);

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setVoicesLoaded(true);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const [winnerCountdown, setWinnerCountdown] = useState(10);
  const onBackRef = useRef(onBack);

  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  // Winner Countdown Timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (winnerData) {
      setWinnerCountdown(10);
      timer = setInterval(() => {
        setWinnerCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            onBackRef.current(); 
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      // Reset to 10 only when there is no winner (idle state)
      setWinnerCountdown(10);
    }
    return () => clearInterval(timer);
  }, [!!winnerData]);

  const bingoSidebarNumbers = Array.from({ length: 75 }, (_, i) => i + 1);

  const amharicNumbers: { [key: number]: string } = {
    1: "አንድ", 2: "ሁለት", 3: "ሶስት", 4: "አራት", 5: "አምስት", 6: "ስድስት", 7: "ሰባት", 8: "ስምንት", 9: "ዘጠኝ", 10: "አስር",
    11: "አስራ አንድ", 12: "አስራ ሁለት", 13: "አስራ ሶስት", 14: "አስራ አራት", 15: "አስራ አምስት", 16: "አስራ ስድስት", 17: "አስራ ሰባት", 18: "አስራ ስምንት", 19: "አስራ ዘጠኝ", 20: "ሀያ",
    21: "ሀያ አንድ", 22: "ሀያ ሁለት", 23: "ሀያ ሶስት", 24: "ሀያ አራት", 25: "ሀያ አምስት", 26: "ሀያ ስድስት", 27: "ሀያ ሰባት", 28: "ሀያ ስምንት", 29: "ሀያ ዘጠኝ", 30: "ሰላሳ",
    31: "ሰላሳ አንድ", 32: "ሰላሳ ሁለት", 33: "ሰላሳ ሶስት", 34: "ሰላሳ አራት", 35: "ሰላሳ አምስት", 36: "ሰላሳ ስድስት", 37: "ሰላሳ ሰባት", 38: "ሰላሳ ስምንት", 39: "ሰላሳ ዘጠኝ", 40: "አርባ",
    41: "አርባ አንድ", 42: "አርባ ሁለት", 43: "አርባ ሶስት", 44: "አርባ አራት", 45: "አርባ አምስት", 46: "አርባ ስድስት", 47: "አርባ ሰባት", 48: "አርባ ስምንት", 49: "አርባ ዘጠኝ", 50: "ሀምሳ",
    51: "ሀምሳ አንድ", 52: "ሀምሳ ሁለት", 53: "ሀምሳ ሶስት", 54: "ሀምሳ አራት", 55: "ሀምሳ አምስት", 56: "ሀምሳ ስድስት", 57: "ሀምሳ ሰባት", 58: "ሀምሳ ስምንት", 59: "ሀምሳ ዘጠኝ", 60: "ስድሳ",
    61: "ስድሳ አንድ", 62: "ስድሳ ሁለት", 63: "ስድሳ ሶስት", 64: "ስድሳ አራት", 65: "ስድሳ አምስት", 66: "ስድሳ ስድስት", 67: "ስድሳ ሰባት", 68: "ስድሳ ስምንት", 69: "ስድሳ ዘጠኝ", 70: "ሰባ",
    71: "ሰባ አንድ", 72: "ሰባ ሁለት", 73: "ሰባ ሶስት", 74: "ሰባ አራት", 75: "ሰባ አምስት"
  };

  const amharicLetters: { [key: string]: string } = {
    'B': 'ቢ',
    'I': 'አይ',
    'N': 'ኤን',
    'G': 'ጂ',
    'O': 'ኦ'
  };

  // Helper for micro-sound effects
  const playSfx = (type: 'call' | 'mark' | 'unmark' | 'error' | 'success') => {
    if (isMuted) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (type === 'call') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
        oscillator.frequency.exponentialRampToValueAtTime(1046.50, audioCtx.currentTime + 0.1); // C6
        gainNode.gain.setValueAtTime(0.04, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
      } else if (type === 'mark') {
        oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.05);
        gainNode.gain.setValueAtTime(0.03, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
      } else if (type === 'unmark') {
        oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.05);
        gainNode.gain.setValueAtTime(0.03, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
      } else if (type === 'error') {
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(100, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      } else if (type === 'success') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(500, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
      }

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.5);
    } catch (e) {
      console.warn("SFX failed", e);
    }
  };

  // Sound Functionality (English)
  const speakNumber = (num: number) => {
    if (isMuted) return;
    
    const letter = getBingoLetter(num);
    const utterance = new SpeechSynthesisUtterance(`${letter} ${num}`);
    utterance.lang = 'en-US';
    
    // Set speaking state
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    // Use the best available English voice
    const voices = window.speechSynthesis.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith('en') || v.name.includes('English'));
    if (englishVoice) utterance.voice = englishVoice;

    utterance.rate = 1.0; 
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    // Cancel any ongoing speech to prevent overlapping and delays
    window.speechSynthesis.cancel();
    
    // Tiny delay to ensure cancellation finishes in some browsers
    setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 50);
  };

  // Auto-mark numbers when a new number is called
  useEffect(() => {
    if (currentCall !== null) {
      speakNumber(currentCall);
    }
  }, [currentCall]);

  // Auto-marking logic: Sync markedNumbers strictly with calledNumbers if isAuto is enabled
  useEffect(() => {
    if (status === "Playing") {
      // Notification sound/speech removed
    }
  }, [status, isMuted]);

  useEffect(() => {
    if (isAuto && !isBanned && (status === "Playing" || status === "Watching")) {
      const numbersOnMyCards = new Set<number>();
      selectedNumbers.forEach(num => {
        generateCardForNumber(num).flat().forEach(cell => {
          if (typeof cell === 'number') numbersOnMyCards.add(cell);
        });
      });

      const validCallsOnMyCards = calledNumbers.filter(n => numbersOnMyCards.has(n));
      const shouldBeMarkedSet = new Set(validCallsOnMyCards);
      
      const needsSync = markedNumbers.length !== validCallsOnMyCards.length || 
                        !markedNumbers.every(n => shouldBeMarkedSet.has(n));

      if (needsSync) {
        setMarkedNumbers(validCallsOnMyCards);
      }
    }
  }, [isAuto, status, selectedNumbers, calledNumbers, markedNumbers, setMarkedNumbers]);

  const totalCardsCount = takenNumbers.length + selectedNumbers.length;
  const formatCountdown = (time: number) => String(time).padStart(2, '0');

  // ቁጥር ሲነካ የሚሰራ ፈንክሽን (Logic)
  const handleNumberClick = (num: number) => {
    if (isBanned) return;

    // 1. በሌላ ሰው የተያዘ ከሆነ -> በደመቅ ያለ ቀይ የእንግሊዘኛ ጽሁፍ ቶስት ማሳየት
    if (takenNumbers.includes(num)) {
      setToastMessage("TAKEN!");
      // error sound removed
      setTimeout(() => setToastMessage(""), 1500);
      return;
    }

    // 2. የያዝናቸውን መልሰን ስንነካው (ከዜሮ በፊት ከሆነ ብሩ ይመለሳል)
    if (selectedNumbers.includes(num)) {
      if (countdown > 0) {
        setSelectedNumbers(selectedNumbers.filter(n => n !== num));
        setWallet(prev => prev + currentStake);
        setToastMessage("RELEASED!");
        playSfx('unmark');
      } else {
        setToastMessage("LOCKED!");
        // error sound removed
      }
      setTimeout(() => setToastMessage(""), 1500);
      return;
    }

    // 3. ዋሌት ላይ በቂ ብር ከሌለ መከልከል
    if (wallet < currentStake) {
      setToastMessage("LOW BALANCE!");
      // error sound removed
      setTimeout(() => setToastMessage(""), 1500);
      return;
    }

    // 4. ከ 3 ካርድ በላይ መያዝ እንዳይችል መከልከል
    if (selectedNumbers.length >= 3) {
      setToastMessage("LIMIT 3!");
      // error sound removed
      setTimeout(() => setToastMessage(""), 1500);
      return;
    }

    // ከዜሮ በኋላ ቁጥር መያዝ አይቻልም
    if (countdown === 0) {
      setToastMessage("GAME IS ACTIVE!");
      // error sound removed
      setTimeout(() => setToastMessage(""), 1500);
      return;
    }

    // 5. አዲስ ቁጥር ሲይዝ -> አረንጓዴ ይሆናል፣ ከዋሌት ላይ ብር ይቀንሳል
    setSelectedNumbers([...selectedNumbers, num]);
    setWallet(prev => prev - currentStake);
    playSfx('mark');
  };

  // 🏆 ቢንጎ በተን ሲነካ ማረጋገጫ
  const handleBingoClaim = () => {
    if (selectedNumbers.length === 0 || isBanned) return;

    // Check if player has at least one unbanned card
    const availableCards = selectedNumbers.filter(num => !bannedCardNumbers.includes(num));
    if (availableCards.length === 0) {
      setToastMessage("ALL CARDS LOCKED");
      setTimeout(() => setToastMessage(""), 1500);
      return;
    }

    // የያዝናቸውን ካርዶች በሙሉ አንድ በአንድ ቼክ ማድረግ
    const myWinners: WinnerDetails[] = [];
    const missedBingoCards: number[] = [];

    for (const num of availableCards) {
      const matrix = generateCardForNumber(num);
      const result = checkBingoStatus(matrix, calledNumbers);
      
      if (result.win) {
        const winPatternNumbers = result.winningIndices.map(([r, c]) => matrix[r][c]);
        const currentClaimValid = currentCall !== null && winPatternNumbers.includes(currentCall);

        if (currentClaimValid) {
          myWinners.push({
            winnerName: "You",
            cardNumber: num,
            matrix: matrix,
            pattern: result.pattern!,
            winningIndices: result.winningIndices,
            isMe: true
          });
        } else {
          // Missed bingo: completed on a previous number
          missedBingoCards.push(num);
        }
      }
    }

    if (myWinners.length > 0) {
      setWinnerData({
        ...myWinners[0],
        allWinners: myWinners,
        othersCount: 0,
        lastCalledNumber: currentCall
      });
      setWallet(prev => prev + prizeAmount);
    } else {
      // Locking Rules:
      // 1. If bingo was missed (ready on previous call), lock THAT card only.
      // 2. Otherwise, find a card that is one away from winning.
      // 3. Otherwise, lock sequentially.

      let cardToBan: number | null = null;
      
      if (missedBingoCards.length > 0) {
        cardToBan = missedBingoCards[0];
      } else {
        // Find one-away card
        for (const num of availableCards) {
          const matrix = generateCardForNumber(num);
          const missingCount = getMinNumbersMissing(matrix, calledNumbers);
          if (missingCount === 1) {
            cardToBan = num;
            break;
          }
        }
      }

      // Default to sequential locking if nothing else found
      if (cardToBan === null) {
        cardToBan = selectedNumbers.find(num => !bannedCardNumbers.includes(num)) || null;
      }

      if (cardToBan !== null) {
        const newBanned = [...bannedCardNumbers, cardToBan];
        setBannedCardNumbers(newBanned);
        
        if (newBanned.length >= selectedNumbers.length) {
          setIsBanned(true); // All cards banned
          setMarkedNumbers([]);
          setWinMessage("🚨 FALSE BINGO! ALL CARDS LOCKED.");
        } else {
          setWinMessage(`🚨 FALSE BINGO! CARD #${cardToBan} LOCKED.`);
        }
        setToastMessage("CARD LOCK");
      }
    }
    setTimeout(() => setToastMessage(""), 1500);
  };

  const getBingoLetter = (num: number) => {
    if (num <= 15) return "B";
    if (num <= 30) return "I";
    if (num <= 45) return "N";
    if (num <= 60) return "G";
    return "O";
  };

  const getLetterColor = (letter: string) => {
    switch (letter) {
      case "B": return "text-red-500";
      case "I": return "text-blue-500";
      case "N": return "text-emerald-500";
      case "G": return "text-amber-500";
      case "O": return "text-indigo-500";
      default: return "text-white";
    }
  };

  if (status === "Playing" || status === "Watching") {
    const isObserver = status === "Watching";
    const _currentPrize = currentStake * 18; // Logic remains but unused for now

    // የግራው ሰሌዳ ቁጥሮች (1-75)
    const mainBoardData = {
      B: Array.from({ length: 15 }, (_, i) => i + 1),
      I: Array.from({ length: 15 }, (_, i) => i + 16),
      N: Array.from({ length: 15 }, (_, i) => i + 31),
      G: Array.from({ length: 15 }, (_, i) => i + 46),
      O: Array.from({ length: 15 }, (_, i) => i + 61),
    };

    return (
      <div className="w-full min-h-screen bg-[#e0f2fe] font-sans flex flex-col relative pb-32">
        
        {/* 🏆 Winner Notification Overlay */}
        <AnimatePresence>
          {winnerData && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => onBack()}
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.9, y: 20, opacity: 0 }}
                transition={{ type: "spring", damping: 25, stiffness: 350 }}
                className="bg-[#9c89c4] rounded-3xl shadow-[0_32px_64px_rgba(0,0,0,0.8)] flex flex-col items-center max-w-[360px] w-full border-[10px] border-[#8a76b5] relative overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                
                {/* Top Banner (Header) */}
                <div className="w-full bg-blue-600 flex flex-col items-center py-4 px-2 border-b-4 border-blue-700">
                  <h2 className="text-white text-3xl font-black italic tracking-tighter drop-shadow-md">BINGO!</h2>
                  <p className="text-white font-bold text-sm tracking-tight mt-1">
                    {winnerData.isMe ? 'You have won the game' : `${winnerData.winnerName} has won the game`}
                  </p>
                </div>

                {/* Card Container Section */}
                <div className="w-full p-4 flex flex-col items-center">
                  <div className="bg-white rounded-xl p-2.5 shadow-2xl border-2 border-slate-200 w-full flex flex-col items-center">
                    <div className="grid grid-cols-5 gap-1 w-full">
                      {/* BINGO Headers */}
                      {['B', 'I', 'N', 'G', 'O'].map((l, i) => {
                        const bg = l === 'B' ? 'bg-amber-500' : 
                                   l === 'I' ? 'bg-emerald-500' : 
                                   l === 'N' ? 'bg-blue-600' : 
                                   l === 'G' ? 'bg-red-500' : 
                                   'bg-purple-700';
                        return (
                          <div key={i} className={`${bg} text-white rounded-sm text-center font-black text-[12px] py-1 shadow-sm border border-white/20 uppercase`}>{l}</div>
                        );
                      })}
                      {winnerData.matrix.map((row, rIdx) => (
                        row.map((cell, cIdx) => {
                          const isWinner = winnerData.winningIndices.some(([wr, wc]) => wr === rIdx && wc === cIdx);
                          const isCalled = typeof cell === 'number' && calledNumbers.includes(cell);
                          const isLastCall = typeof cell === 'number' && cell === winnerData.lastCalledNumber;
                          
                          return (
                            <div 
                              key={`${rIdx}-${cIdx}`}
                              className={`aspect-square w-full flex items-center justify-center rounded-sm text-[11px] font-black transition-all relative overflow-hidden border border-slate-100
                                ${cell === '⭐' ? 'bg-emerald-500 text-white' : 
                                  isWinner ? 'bg-emerald-500 text-white shadow-inner scale-[1.02] z-10' : 
                                  isCalled ? 'bg-yellow-200 text-amber-800' : 'bg-white text-slate-900'}
                              `}
                            >
                              <span className={isLastCall ? 'animate-bounce drop-shadow-sm' : ''}>
                                {cell === '⭐' ? <Star className="w-3 h-3" fill="yellow" stroke="yellow" /> : cell}
                              </span>
                            </div>
                          );
                        })
                      ))}
                    </div>
                    
                    {/* Board ID Section */}
                    <div className="mt-3 w-full text-center">
                      <p className="text-slate-400 font-black text-sm uppercase tracking-wider">
                        Board number {winnerData.cardNumber}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bottom Banner (Button/Timer) */}
                <div className="w-full px-4 pb-4">
                  <div className="bg-blue-600 rounded-2xl w-full py-4 flex items-center justify-center border-b-4 border-blue-700 shadow-lg active:scale-95 transition-all overflow-hidden">
                    <AnimatePresence mode="popLayout">
                      <motion.span 
                        key={winnerCountdown}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -20, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        className="text-white text-4xl font-black drop-shadow-md tabular-nums"
                      >
                        {winnerCountdown}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                </div>

              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* 1. Floating Sound Controls */}
        <button 
          onClick={() => setIsMuted(!isMuted)}
          className="fixed right-6 top-6 flex items-center justify-center active:scale-90 transition-all z-50"
        >
          {isMuted ? (
            <VolumeX className="w-5 h-5 text-red-500" />
          ) : (
            <Volume2 className={`w-5 h-5 text-blue-600 ${isSpeaking ? 'animate-pulse' : ''}`} />
          )}
          {isSpeaking && !isMuted && (
            <motion.div 
              layoutId="sound-pulse"
              className="absolute inset-0 rounded-full bg-blue-400/20"
              animate={{ scale: [1, 1.4, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            />
          )}
        </button>

        {/* 2. Top Stats Bar (Sticky) */}
        <div className="grid grid-cols-4 gap-2 p-3 bg-white/95 backdrop-blur-md sticky top-0 z-40 border-b border-blue-100 shrink-0">
          <div className="bg-blue-700 text-white text-center rounded-2xl py-2 px-0.5 shadow-lg border border-blue-600/50">
            <div className="text-[11px] font-black tracking-widest text-blue-100 uppercase">PLAYERS</div>
            <div className="text-[20px] font-black mt-[-2px] leading-tight">{playersCount}</div>
          </div>
          <div className="bg-blue-700 text-white text-center rounded-2xl py-2 px-0.5 shadow-lg border border-blue-600/50">
            <div className="text-[11px] font-black tracking-widest text-blue-100 uppercase">PRIZE</div>
            <div className="text-[20px] font-black text-yellow-300 mt-[-2px] leading-tight">{prizeAmount.toLocaleString()}</div>
          </div>
          <div className="bg-blue-700 text-white text-center rounded-2xl py-2 px-0.5 shadow-lg border border-blue-600/50">
            <div className="text-[11px] font-black tracking-widest text-blue-100 uppercase">STAKE</div>
            <div className="text-[20px] font-black mt-[-2px] leading-tight">{currentStake}</div>
          </div>
          <div className="bg-blue-700 text-white text-center rounded-2xl py-2 px-0.5 shadow-lg border border-blue-600/50">
            <div className="text-[11px] font-black tracking-widest text-blue-100 uppercase">CALLED</div>
            <div className="text-[20px] font-black mt-[-2px] leading-tight">{calledNumbers.length}</div>
          </div>
        </div>

        {/* Unified Layout with Side-by-Side View */}
        <div className="flex flex-row p-2 gap-2 flex-grow items-start">
          
          {/* LEFT: Board */}
          <div className="w-[42%] bg-[#cbd5e1] rounded-xl p-1.5 shadow-inner shrink-0 sticky top-[70px]">
            <div className="grid grid-cols-5 gap-x-1 mb-1">
              <div className="bg-[#ef4444] text-white font-black text-center rounded-[3px] text-xs py-0.5">B</div>
              <div className="bg-[#3b82f6] text-white font-black text-center rounded-[3px] text-xs py-0.5">I</div>
              <div className="bg-[#22c55e] text-white font-black text-center rounded-[3px] text-xs py-0.5">N</div>
              <div className="bg-[#eab308] text-white font-black text-center rounded-[3px] text-xs py-0.5">G</div>
              <div className="bg-[#6366f1] text-white font-black text-center rounded-[3px] text-xs py-0.5">O</div>
            </div>
            <div className="grid grid-cols-5 gap-x-1 gap-y-[6px]">
              {Array.from({ length: 15 }).map((_, rowIndex) => (
                <React.Fragment key={rowIndex}>
                  {(Object.keys(mainBoardData) as Array<keyof typeof mainBoardData>).map((letter) => {
                    const num = mainBoardData[letter][rowIndex];
                    const isCurrent = num === currentCall;
                    const isCalled = calledNumbers.includes(num);
                    return (
                      <div 
                        key={`${letter}-${rowIndex}`} 
                        className={`text-center rounded-[3px] text-[10px] py-[6px] font-bold transition-all duration-300 
                          ${isCurrent ? 'bg-red-600 text-white shadow-lg animate-blink' : 
                            isCalled ? 'bg-emerald-500 text-white shadow-md' : 'bg-[#94a3b8] text-[#0f172a]'}`}
                      >
                        {num}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-3">
            <div 
              onClick={() => currentCall && speakNumber(currentCall)}
              className={`bg-[#1d64f2] rounded-xl p-3 text-white flex items-center shadow-md h-[48px] relative cursor-pointer active:opacity-80 transition-all ${isSpeaking ? 'ring-2 ring-yellow-400 ring-offset-2' : ''}`}
            >
              <div className="flex flex-col">
                <span className="text-[11px] font-bold leading-none">Current</span>
                {isSpeaking && (
                  <div className="flex gap-0.5 mt-1">
                    <motion.div animate={{ height: [4, 8, 4] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-0.5 bg-yellow-300 rounded-full" />
                    <motion.div animate={{ height: [8, 4, 8] }} transition={{ repeat: Infinity, duration: 0.5, delay: 0.1 }} className="w-0.5 bg-yellow-300 rounded-full" />
                    <motion.div animate={{ height: [4, 10, 4] }} transition={{ repeat: Infinity, duration: 0.5, delay: 0.2 }} className="w-0.5 bg-yellow-300 rounded-full" />
                  </div>
                )}
              </div>
              
              <div className={`absolute right-[-4px] top-1/2 -translate-y-1/2 w-[54px] h-[54px] bg-white rounded-full border-[4px] flex items-center justify-center shadow-xl z-20 transition-all duration-300 ${currentCall ? 'border-yellow-400' : 'border-[#94a3b8]'} ${isSpeaking ? 'scale-110 shadow-yellow-200' : ''}`}>
                <span className={`font-black text-sm text-center leading-none ${currentCall ? 'text-zinc-950' : 'text-[#334155]'}`}>
                  {currentCall ? (
                    <>
                      <div className="text-[10px] opacity-70 mb-[-2px]">{getBingoLetter(currentCall)}</div>
                      <div className="text-xl">{currentCall}</div>
                    </>
                  ) : "..."}
                </span>
                {currentCall && (
                  <div className="absolute -right-1 -top-1 bg-white rounded-full p-1 shadow-sm border border-slate-100">
                    <Volume2 className={`w-3 h-3 ${isSpeaking ? 'text-blue-500 animate-pulse' : 'text-slate-400'}`} />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1 shrink-0">
              {[3, 2, 1, 0].map((i) => {
                const prevNum = calledNumbers[calledNumbers.length - 1 - i];
                const letter = prevNum ? getBingoLetter(prevNum) : "";
                const bgColorMap: Record<string, string> = { B: "bg-red-400", I: "bg-blue-500", N: "bg-emerald-500", G: "bg-yellow-500", O: "bg-indigo-500" };
                const isLatest = i === 0 && prevNum;
                
                return (
                  <motion.div 
                    key={i} 
                    animate={isLatest ? { scale: [1, 1.15, 1], filter: ["brightness(1)", "brightness(1.5)", "brightness(1)"] } : {}}
                    transition={isLatest ? { repeat: Infinity, duration: 1.5 } : {}}
                    className={`${prevNum ? bgColorMap[letter] : 'bg-slate-300'} rounded-md text-white font-black text-center py-1 text-[10px] shadow-sm 
                      ${isLatest ? 'ring-2 ring-white ring-offset-2 z-10 shadow-lg' : ''}`}
                  >
                    {prevNum || "--"}
                  </motion.div>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl p-2 shadow-md border border-slate-200">
              <div className="flex items-center gap-1.5 mb-2 justify-center">
                <span className="text-[#64748b] text-[10px] font-bold">AUTO</span>
                <button 
                  onClick={() => setIsAuto(!isAuto)}
                  className={`w-8 h-4 rounded-full p-[2px] ${isAuto ? 'bg-blue-600' : 'bg-slate-300'}`}
                >
                  <div className={`bg-white w-[12px] h-[12px] rounded-full transform transition-transform ${isAuto ? 'translate-x-[16px]' : 'translate-x-0'}`} />
                </button>
              </div>

              {isObserver ? (
                <div className="py-6 text-center text-slate-400 text-[10px] font-bold uppercase italic">Watching...</div>
              ) : (
                <div className={`flex flex-col items-center gap-1`}>
                  {selectedNumbers.map((num, idx) => {
                    const isMiddleCard = selectedNumbers.length === 3 && idx === 1;
                    return (
                      <div 
                        key={num} 
                        className={`transition-all duration-300 w-full relative
                          ${selectedNumbers.length === 2 ? 'scale-[0.94] -my-2' : 
                            selectedNumbers.length === 3 ? 'scale-[0.88] -my-4' : 'scale-100'}
                          ${isMiddleCard ? 'z-30 ring-4 ring-blue-500 ring-offset-2 rounded-2xl shadow-[0_0_25px_rgba(59,130,246,0.5)] scale-[0.92] brightness-110' : 'z-10'}
                        `}
                      >
                        {isMiddleCard && (
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-40 bg-blue-600 text-white text-[8px] font-black px-2 py-0.5 rounded-full shadow-lg border border-blue-400 uppercase">
                            Main Card
                          </div>
                        )}
                        <CardDisplay 
                          cardNumber={num} 
                          calledNumbers={calledNumbers} 
                          markedNumbers={markedNumbers} 
                          setMarkedNumbers={setMarkedNumbers}
                          isAuto={isAuto}
                          isSmall={selectedNumbers.length > 1}
                          isBanned={isBanned}
                          bannedCardNumbers={bannedCardNumbers}
                          playSfx={playSfx}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {!isObserver && !isBanned && (
              <button 
                onClick={handleBingoClaim} 
                className="w-full py-4 bg-[#1d64f2] hover:bg-blue-700 text-white rounded-2xl font-black text-base shadow-2xl active:scale-95 transition-all uppercase tracking-widest mt-2"
              >
                BINGO!
              </button>
            )}
            
            <div className="pt-8">
              <button 
                onClick={onBack} 
                className="w-full text-[10px] font-bold text-white/70 py-1.5 bg-red-600/40 hover:bg-red-600 rounded-lg transition-all active:scale-95 uppercase tracking-tighter"
              >
                Leave Game
              </button>
            </div>
            {winMessage && <div className={`p-2 rounded-lg text-center text-[10px] font-black uppercase ${isBanned ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>{winMessage}</div>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center min-h-screen bg-[#e0f2fe] p-4 font-sans select-none relative w-full">
      
      {/* 📊 1. TOP HEADER (STATUS BAR - 4 Boxes: STATUS, WALLET, PLAYERS, STAKE) */}
      <div className="w-full grid grid-cols-4 gap-2 mb-4 shrink-0 px-1 relative">
        {/* STATUS (Shows Countdown or ACTIVE) */}
        <div className="bg-gradient-to-b from-[#2e4c60] to-[#1a2f3e] text-white py-3 px-1 rounded-2xl text-center shadow-md border-b-4 border-[#14232f] relative">
          <div className="text-[9px] font-bold tracking-tighter text-slate-300 uppercase">STATUS</div>
          {countdown > 0 ? (
            <div className="text-lg font-black text-amber-400 mt-0.5 tabular-nums">{countdown}s</div>
          ) : (
            <div className="text-sm font-black text-red-500 mt-1 uppercase animate-pulse">ACTIVE</div>
          )}
        </div>

        {/* WALLET */}
        <div className="bg-gradient-to-b from-[#2e4c60] to-[#1a2f3e] text-white py-3 px-1 rounded-2xl text-center shadow-md border-b-4 border-[#14232f] flex flex-col items-center justify-center">
          <div className="text-[9px] font-bold tracking-tighter text-slate-300 uppercase">WALLET</div>
          <div className="text-[11px] font-black text-white tabular-nums">{wallet}</div>
        </div>

        {/* PLAYERS (Count of participants) */}
        <div className="bg-gradient-to-b from-[#2e4c60] to-[#1a2f3e] text-white py-3 px-1 rounded-2xl text-center shadow-md border-b-4 border-[#14232f]">
          <div className="text-[9px] font-bold tracking-tighter text-slate-300 uppercase">PLAYERS</div>
          <div className="text-lg font-black mt-0.5">{playersCount}</div>
        </div>

        {/* STAKE */}
        <div className="bg-gradient-to-b from-[#2e4c60] to-[#1a2f3e] text-white py-3 px-1 rounded-2xl text-center shadow-md border-b-4 border-[#14232f]">
          <div className="text-[9px] font-bold tracking-tighter text-slate-300 uppercase">STAKE</div>
          <div className="text-lg font-black mt-0.5 text-sky-400">
            {currentStake}
          </div>
        </div>
      </div>

      {/* ⚠️ 2. TOAST WARNING (Compact & Fast) */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute top-[45%] z-50 bg-red-400 text-white px-4 py-2 rounded-full shadow-xl text-center font-black text-[10px] tracking-widest uppercase"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 🔢 3. 1-400 SCROLLABLE GRID (Expanded to show 400 numbers) */}
      <div className="relative flex-1 flex flex-col min-h-0">
        <div className={`mx-auto w-full max-w-[340px] bg-white rounded-2xl p-3 shadow-inner flex-1 overflow-y-auto max-h-[420px] border border-slate-300/60 scrollbar-thin mb-3 transition-all ${isBanned ? 'opacity-20 blur-[1px] pointer-events-none' : ''}`}>
          <div className="grid grid-cols-10 gap-1">
            {totalNumbers.map((num) => {
              const isTaken = takenNumbers.includes(num);
              const isSelected = selectedNumbers.includes(num);

              return (
                <button
                  key={num}
                  onClick={() => handleNumberClick(num)}
                  className={`
                    aspect-square rounded-[4px] text-[11px] font-extrabold transition-all duration-150 flex items-center justify-center
                    ${isTaken ? 'bg-red-400 text-white scale-95 shadow-inner' : ''}
                    ${isSelected ? 'bg-[#3ca24b] text-white scale-105 shadow-md ring-2 ring-emerald-400 z-10' : ''}
                    ${!isTaken && !isSelected ? 'bg-[#f1f5f9] text-[#1e293b] hover:bg-slate-200 active:scale-90 border border-slate-200/50' : ''}
                  `}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>

        {isBanned && (
          <div className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none">
            <motion.div 
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-red-400/90 text-white px-6 py-3 rounded-2xl shadow-2xl border-4 border-red-200 backdrop-blur-md flex flex-col items-center gap-1"
            >
              <Lock className="w-8 h-8" />
              <span className="font-black text-xl tracking-tighter uppercase">CARD LOCKED</span>
              <span className="text-[10px] font-bold opacity-80 uppercase tracking-widest">False Bingo Penalty</span>
            </motion.div>
          </div>
        )}
      </div>

      {/* 🎫 4. SELECTED BINGO CARDS PREVIEW (Now at the bottom) */}
      <div className="w-full my-1 bg-white/40 p-1.5 rounded-2xl border border-slate-200/40 min-h-[90px] flex items-center justify-center">
        {selectedNumbers.length === 0 ? (
          <div className="text-center text-slate-400 text-[9px] py-4 font-medium italic">
            እባክዎ ቁጥር ይምረጡ (ቢበዛ 2 ካርድ)
          </div>
        ) : (
          <div className="flex gap-2 w-full justify-center overflow-x-auto py-1 scrollbar-hide">
            {selectedNumbers.map((num) => {
              const matrix = generateCardForNumber(num);
              return (
                <motion.div 
                  key={num}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`bg-white p-1 rounded-lg shadow-sm border border-slate-200/80 flex flex-col items-center w-[30%] shrink-0 ${isBanned ? 'grayscale opacity-60' : ''}`}
                >
                  <div className="text-[8px] font-black text-emerald-600 mb-0.5">Card #{num}</div>
                  <div className="grid grid-cols-5 gap-[1px] bg-slate-200 p-0.5 rounded-sm w-full">
                    {matrix.flat().map((cell, idx) => {
                      const isMarked = !isBanned && (cell === "⭐" || (typeof cell === 'number' && calledNumbers.includes(cell)));
                      return (
                        <div 
                          key={idx} 
                          className={`aspect-square flex items-center justify-center text-[7px] font-bold rounded-[1px] ${
                            cell === "⭐" ? "bg-amber-100 text-amber-500 text-[8px]" : 
                            isMarked ? "bg-emerald-500 text-white" : "text-slate-800 bg-white"
                          }`}
                        >
                          {cell}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* WIN / BAN STATUS MESSAGE */}
      {winMessage && (
        <div className={`w-full p-2 rounded-xl text-center text-[10px] font-black uppercase my-1 ${isBanned ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
          {winMessage}
        </div>
      )}

      {/* 🔘 5. ACTION CONTROLS */}
      <div className="w-full flex flex-col gap-1.5 shrink-0 mt-3 mb-6">
        {/* 🔙 BACK TO LOBBY BUTTON (RED BACKGROUND) */}
        <button 
          onClick={onBack}
          className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-4 rounded-2xl shadow-xl active:scale-95 transition-all text-sm flex items-center justify-center gap-2 uppercase tracking-widest border-b-4 border-red-800"
        >
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
      </div>


    </div>
  );
};

// Get weekly tournament details/countdown based on Ethiopian Local Time (UTC+3)
const getEthiopianWeeklyStatus = () => {
  const now = new Date();
  // Server/Local UTC time conversion to Ethiopian EAT (UTC+3)
  const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
  const eatDate = new Date(utcMs + (3 * 3600000));

  const day = eatDate.getDay(); // 0 is Sunday, 1 is Monday, ..., 6 is Saturday
  const hours = eatDate.getHours();
  const minutes = eatDate.getMinutes();

  // Sunday Showcase window: from Sunday evening 12:01 (6:01 PM EAT, 18:01) to Sunday night 11:59 (11:59 PM EAT, 23:59)
  const isSundayShowcase = (day === 0) && (
    (hours === 18 && minutes >= 1) ||
    (hours > 18 && hours < 24)
  );

  // Active Countdown: Monday morning to Sunday evening 12:00 (6:00 PM EAT, 18:00)
  const targetSunday = new Date(eatDate);
  const daysUntilSunday = (7 - day) % 7;
  targetSunday.setDate(eatDate.getDate() + daysUntilSunday);
  targetSunday.setHours(18, 0, 0, 0);

  // If Sunday 18:00 is reached or past, target the upcoming Sunday
  if (day === 0 && (hours > 18 || (hours === 18 && minutes >= 0))) {
    targetSunday.setDate(targetSunday.getDate() + 7);
  }

  const diff = targetSunday.getTime() - eatDate.getTime();
  const daysVal = Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  const hoursVal = Math.max(0, Math.floor((diff / (1000 * 60 * 60)) % 24));
  const minutesVal = Math.max(0, Math.floor((diff / 1000 / 60) % 60));
  const secondsVal = Math.max(0, Math.floor((diff / 1000) % 60));

  return {
    isSundayShowcase,
    timeLeft: {
      days: daysVal,
      hours: hoursVal,
      minutes: minutesVal,
      seconds: secondsVal,
    }
  };
};

export default function App() {
  const homeCutPercent = 20;
  const [activeView, setActiveView] = useState<View>('games');
  const [currentStake, setCurrentStake] = useState(10);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [balance, setBalance] = useState(646);

  // --- Lifted Game States ---
  const [gameStatus, setGameStatus] = useState<"Ready" | "Playing" | "Watching">("Ready");
  const [calledNumbers, setCalledNumbers] = useState<number[]>([]);
  const [currentCall, setCurrentCall] = useState<number | null>(null);
  const [markedNumbers, setMarkedNumbers] = useState<number[]>([]);
  const [isBanned, setIsBanned] = useState(false);
  const [bannedCardNumbers, setBannedCardNumbers] = useState<number[]>([]);
  const [winMessage, setWinMessage] = useState("");
  const [winnerData, setWinnerData] = useState<WinnerData | null>(null);
  const [gameCountdown, setGameCountdown] = useState(30);
  const [takenNumbers, setTakenNumbers] = useState<number[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isSundayShowcase, setIsSundayShowcase] = useState(false);
  const [showcaseOffset, setShowcaseOffset] = useState(0);
  const [showDetails, setShowDetails] = useState(false);
  const [showPrizesDetails, setShowPrizesDetails] = useState(false);
  const [activeTab, setActiveTab] = useState('daily');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const prizes = [4000, 3300, 2800, 2300, 1900, 1600, 1300, 1100, 900, 800];

  const [stakes, setStakes] = useState<Stake[]>([
    { id: 1, amount: 10, countdown: 20, players: 0, isCounting: true, isActiveGame: false, hasJoined: false },
    { id: 2, amount: 20, countdown: 30, players: 0, isCounting: true, isActiveGame: false, hasJoined: false },
    { id: 3, amount: 50, countdown: 46, players: 0, isCounting: true, isActiveGame: false, hasJoined: false },
    { id: 4, amount: 100, countdown: 60, players: 0, isCounting: true, isActiveGame: false, hasJoined: false },
    { id: 5, amount: 500, countdown: 90, players: 0, isCounting: true, isActiveGame: false, hasJoined: false },
    { id: 6, amount: 1000, countdown: 120, players: 0, isCounting: true, isActiveGame: false, hasJoined: false },
  ]);

  const handleBack = useCallback(() => {
    setActiveView('games');
    
    // Check if the current game is active / they joined with some numbers
    const activeStake = stakes.find(s => s.amount === currentStake);
    const hasJoinedCurrent = activeStake && activeStake.hasJoined && selectedNumbers.length > 0;
    
    // If they have joined the game and there's no winner yet, do NOT reset the game state.
    // This allows them to rejoin later while the game is running.
    if (hasJoinedCurrent && !winnerData) {
      return;
    }
    
    // When manually leaving or auto-resetting after a win, reset the game state
    setGameStatus("Ready");
    setCalledNumbers([]);
    setCurrentCall(null);
    setMarkedNumbers([]);
    setSelectedNumbers([]); // Clear my cards
    setIsBanned(false);
    setBannedCardNumbers([]);
    setWinMessage("");
    setGameCountdown(30);
    setTakenNumbers([]); // Clear all taken numbers
    setWinnerData(null);
    // Reset the joined state of the current stake so it can be re-joined with a full countdown and reset players
    setStakes(prev => prev.map(s => s.amount === currentStake ? { ...s, hasJoined: false, isActiveGame: false, isCounting: true, countdown: 30, players: 0 } : s));
  }, [currentStake, stakes, selectedNumbers, winnerData]);

  useEffect(() => {
    const timer = setInterval(() => {
      setStakes(prevStakes =>
        prevStakes.map(stake => {
          if (stake.isCounting && stake.countdown > 0) {
            const newCountdown = Math.max(0, stake.countdown - 1);

            if (newCountdown === 0) {
              // Set a duration for the active game (e.g., 60 seconds)
              return { ...stake, countdown: 60, isCounting: false, isActiveGame: true };
            }
            return { ...stake, countdown: newCountdown };
          } else if (stake.isActiveGame && stake.countdown > 0) {
            // Keep the active game countdown above 5 seconds if the user is currently playing or watching this stake's active game
            if (stake.amount === currentStake && stake.hasJoined && (gameStatus === "Playing" || gameStatus === "Watching") && !winnerData) {
              return { ...stake, countdown: Math.max(5, stake.countdown - 1) };
            }
            return { ...stake, countdown: Math.max(0, stake.countdown - 1) };
          } else if (stake.isActiveGame && stake.countdown === 0) {
            // If the current game being played just ended, reset the lifted state
            if (stake.amount === currentStake && stake.hasJoined) {
              if ((gameStatus === "Playing" || gameStatus === "Watching") && !winnerData) {
                // Return same stake with a grace countdown of 10 instead of resetting
                return { ...stake, countdown: 10 };
              }
              setGameStatus("Ready");
              setCalledNumbers([]);
              setCurrentCall(null);
              setMarkedNumbers([]);
              setSelectedNumbers([]);
              setIsBanned(false);
              setBannedCardNumbers([]);
              setWinMessage("");
              setGameCountdown(30);
              setTakenNumbers([]);
              setWinnerData(null);
            }
            // Reset to counting again with 0 players
            return { 
              ...stake, 
              isCounting: true, 
              isActiveGame: false, 
              hasJoined: false,
              countdown: Math.floor((30 + Math.floor(Math.random() * 60)) / 2) * 2,
              players: 0
            };
          }
          return stake;
        })
      );
      
      const status = getEthiopianWeeklyStatus();
      setIsSundayShowcase(status.isSundayShowcase);
      setTimeLeft(status.timeLeft);
    }, 1000);
    return () => clearInterval(timer);
  }, [currentStake, gameStatus, activeView]);

  // Rotate Sunday top-winners showcase every 10 seconds
  useEffect(() => {
    let intervalId: any = null;
    if (isSundayShowcase) {
      intervalId = setInterval(() => {
        setShowcaseOffset((prev) => (prev + 3) % 10);
      }, 10000);
    } else {
      setShowcaseOffset(0);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isSundayShowcase]);

  // Sync the lobby players count with active participants (cards taken)
  useEffect(() => {
    if (activeView === 'game' && gameStatus === "Ready") {
       const totalCards = takenNumbers.length + selectedNumbers.length;
       setStakes(prev => prev.map(s => 
          s.amount === currentStake ? { ...s, players: totalCards } : s
       ));
    }
  }, [takenNumbers.length, selectedNumbers.length, activeView, gameStatus, currentStake]);

  // Sync Game Countdown with the Lobby Stakes timer
  useEffect(() => {
    if (activeView === 'game' && gameStatus === "Ready") {
      const stake = stakes.find(s => s.amount === currentStake);
      if (stake) {
        if (stake.isCounting) {
          setGameCountdown(stake.countdown);
        } else if (stake.isActiveGame) {
          setGameCountdown(0);
        }
      }
    }
  }, [stakes, activeView, gameStatus, currentStake]);

  // --- Global Game Logic (Running in background) ---
  useEffect(() => {
    if (gameStatus === "Ready") {
      const activeStake = stakes.find(s => s.amount === currentStake);
      const isStakeActive = activeStake?.isActiveGame;

      if (gameCountdown === 0 || (activeView === 'game' && isStakeActive)) {
        if (selectedNumbers.length > 0) {
          setGameStatus("Playing");
        } else if (activeView === 'game') {
          // If we are in the game view but didn't pick cards, we watch or go back
          setGameStatus("Watching");
          setActiveView('games');
        }
      }
    }
  }, [gameStatus, gameCountdown, stakes, currentStake, selectedNumbers.length, activeView, setActiveView]);

  useEffect(() => {
    if ((gameStatus !== "Playing" && gameStatus !== "Watching") || winnerData) {
      return;
    }

    const gameTimer = setInterval(() => {
      setCalledNumbers(prevCalled => {
        if (prevCalled.length >= 75 || winnerData) {
          clearInterval(gameTimer);
          return prevCalled;
        }

        const remaining = Array.from({ length: 75 }, (_, i) => i + 1).filter(n => !prevCalled.includes(n));
        if (remaining.length === 0) return prevCalled;
        
        const next = remaining[Math.floor(Math.random() * remaining.length)];
        setCurrentCall(next);
        return [...prevCalled, next];
      });
    }, 4000);

    return () => clearInterval(gameTimer);
  }, [gameStatus, winnerData]);

  const calculatePrize = (stakeAmount: number, playersCount: number) => {
    const totalPool = stakeAmount * playersCount;
    const commission = totalPool * (homeCutPercent / 100);
    return totalPool - commission;
  };

  const formatTimer = (time: number) => {
    return time.toString().padStart(2, '0');
  };

  const formatPhoneNumber = (index: number) => {
    const prefixDigit = index % 3 === 0 ? "7" : "9";
    const last2 = (10 + (index % 90)).toString().padStart(2, '0');
    return `251${prefixDigit}••••••${last2}`;
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setStakes(prev => prev.map(s => ({
        ...s,
        players: s.players > 0 ? s.players + Math.floor(Math.random() * 2) : s.players
      })));
    }, 800);
  };

  const handleReload = () => {
    // Reset game state instead of page reload so user stays in the current view
    setGameStatus("Ready");
    setCalledNumbers([]);
    setCurrentCall(null);
    setMarkedNumbers([]);
    setIsBanned(false);
    setWinMessage("");
    setGameCountdown(30);
  };

interface GamesViewProps {
  balance: number;
  isRefreshing: boolean;
  stakes: Stake[];
  handleRefresh: () => void;
  handleReload: () => void;
  calculatePrize: (amount: number, players: number) => number;
  formatTimer: (time: number) => string;
  onPlay: (amount: number) => void;
  timeLeft: { days: number; hours: number; minutes: number; seconds: number };
  isSundayShowcase: boolean;
  showcaseOffset: number;
  showPrizesDetails: boolean;
  setShowPrizesDetails: (val: boolean) => void;
}

const GamesView = ({
  balance,
  isRefreshing,
  stakes,
  handleRefresh,
  handleReload,
  calculatePrize,
  formatTimer,
  onPlay,
  timeLeft,
  isSundayShowcase,
  showcaseOffset,
  showPrizesDetails,
  setShowPrizesDetails
}: GamesViewProps) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const sundayWinners = getLeaderboardData('weekly').slice(0, 10);
  const slides = [
    "🏆 የዋንጫ BINGO የ 20,000 ብር አሸናፊ ይሁኑ 🏆",
    "🔥 በየቀኑ ታላቅ የእድል ሙከራዎች እና ልዩ ሽልማቶች! 🔥",
    "🎉 ፈጣን ክፍያ በደቂቃዎች ውስጥ ለእርስዎ! 🎉",
    "✨ ዛሬ ይጫወቱ፣ ልዩ የክፍያ ስጦታዎችን ያግኙ! ✨"
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-[#e0f2fe] min-h-screen p-4 pb-24">
      {/* 🏆 Slideshow Tournament Promo Banner with Elegant Giant Countdown */}
      <div className="bg-gradient-to-r from-[#0369a1] via-[#1d64f2] to-[#0ea5e9] rounded-2xl p-5 mb-4 text-center border border-blue-400 relative overflow-hidden shadow-lg shadow-blue-500/10">
        <div className="absolute inset-0 bg-white/10 opacity-10 pointer-events-none animate-pulse"></div>
        
        {/* Animated Headline Slideshow - height-constrained to prevent layout shift */}
        <div className="h-14 flex items-center justify-center relative overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.h3
              key={currentSlide}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="text-white text-sm md:text-base font-black tracking-tight drop-shadow-md absolute w-full px-2 flex justify-center items-center"
            >
              {currentSlide === 0 ? (
                <motion.span
                  animate={{ 
                    boxShadow: [
                      "0 0 12px rgba(251, 191, 36, 0.4), inset 0 0 4px rgba(255, 255, 255, 0.3)",
                      "0 0 25px rgba(251, 191, 36, 0.9), inset 0 0 10px rgba(255, 255, 255, 0.5)",
                      "0 0 12px rgba(251, 191, 36, 0.4), inset 0 0 4px rgba(255, 255, 255, 0.3)"
                    ],
                    opacity: [0.9, 1, 0.9],
                    scale: [0.98, 1, 0.98]
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className="inline-flex items-center justify-center bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-600 px-6 py-2 rounded-full text-slate-900 border border-yellow-250 shadow-md relative overflow-hidden"
                >
                  {/* Shiny Reflection Line Effect */}
                  <motion.div
                    animate={{ x: ["-150%", "250%"] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/85 to-transparent -skew-x-12"
                  />
                  <span className="relative z-10 flex items-center gap-1 font-extrabold text-[#0f172a]">
                    {slides[currentSlide]}
                  </span>
                </motion.span>
              ) : (
                /* Only the active text itself glows and fades in/out (ቡግ እልም የሚለው) */
                <motion.span
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                  className="inline-block"
                >
                  {slides[currentSlide]}
                </motion.span>
              )}
            </motion.h3>
          </AnimatePresence>
        </div>

        {isSundayShowcase ? (
          <div className="mt-4 w-full max-w-sm mx-auto flex flex-col items-center">
            {/* Pulsing Gold Trophy Container Label */}
            <span className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 rounded-full text-[10px] md:text-[11px] font-black text-slate-900 uppercase tracking-wide mb-2.5 shadow-[0_0_15px_rgba(245,158,11,0.4)] border border-yellow-350 inline-flex items-center gap-1.5 animate-bounce">
              <Trophy className="w-3.5 h-3.5 text-slate-900" fill="currentColor" />
              የዚህ ሳምንት ታላላቅ አሸናፊዎች
            </span>
            
            {/* Sliding Container Card */}
            <div className="w-full bg-black/45 backdrop-blur-md rounded-2xl border border-yellow-500/20 p-2.5 h-[172px] flex flex-col justify-between overflow-hidden relative">
              <div className="absolute inset-0 bg-yellow-500/[0.01] pointer-events-none"></div>
              <AnimatePresence mode="wait">
                <motion.div 
                  key={showcaseOffset}
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col gap-1.5 h-full justify-center"
                >
                  {[
                    sundayWinners[showcaseOffset % 10],
                    sundayWinners[(showcaseOffset + 1) % 10],
                    sundayWinners[(showcaseOffset + 2) % 10]
                  ].map((player, idx) => {
                    if (!player) return null;
                    const rank = player.rank;
                    const isPodium = rank <= 3;
                    const badgeStyles = rank === 1 ? 'from-yellow-300 to-amber-500 text-amber-950 border border-yellow-100' :
                                      rank === 2 ? 'from-slate-200 to-slate-400 text-slate-950 border border-slate-100' :
                                      rank === 3 ? 'from-orange-400 to-amber-700 text-orange-50 border border-orange-200' :
                                      'from-[#312e81]/60 to-[#1e1b4b]/60 text-indigo-200 border border-indigo-500/10';
                    return (
                      <div key={player.rank} className="flex items-center justify-between bg-white/[0.03] hover:bg-white/[0.05] px-3 py-1.5 rounded-xl border border-white/5 transition-all text-left">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Rank Circle */}
                          <div className={`w-6 h-6 rounded-lg font-black text-[10px] flex items-center justify-center bg-gradient-to-br ${badgeStyles} shrink-0 shadow-md`}>
                            {rank}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-mono font-bold text-white tracking-tight flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>
                              {player.phone}
                            </p>
                            <p className="text-[9px] font-black text-slate-400 pl-2.5 truncate">{player.name}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-black text-teal-400 bg-teal-950/35 px-1.5 py-0.5 rounded-full border border-teal-500/10 shrink-0">
                            {player.wins} 🏆
                          </span>
                          <span className="text-[10px] font-extrabold text-yellow-400 italic shrink-0">
                            {player.prize?.toLocaleString()} ETB
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        ) : (
          /* Big styled Countdown with numbers doubled in size, without labels */
          <div className="mt-3.5 flex flex-col items-center font-sans">
            <span className="px-3.5 py-1.5 bg-black/30 backdrop-blur-sm border border-white/10 rounded-full text-[10px] md:text-[11px] font-black text-sky-200 uppercase tracking-wider mb-2.5 shadow-sm inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
              የጨዋታው ማብቂያ
            </span>
            <div className="flex items-center gap-1.5 font-mono text-3xl md:text-4xl font-extrabold text-white bg-black/40 px-5 py-2 rounded-2xl shadow-inner border border-white/10 tracking-wider">
              <span className="text-yellow-300 drop-shadow-md">{timeLeft.days.toString().padStart(2, '0')}</span>
              <span className="text-white/40 animate-pulse">:</span>
              <span className="text-yellow-300 drop-shadow-md">{timeLeft.hours.toString().padStart(2, '0')}</span>
              <span className="text-white/40 animate-pulse">:</span>
              <span className="text-yellow-300 drop-shadow-md">{timeLeft.minutes.toString().padStart(2, '0')}</span>
              <span className="text-white/40 animate-pulse">:</span>
              <span className="text-yellow-300 drop-shadow-md animate-pulse">{timeLeft.seconds.toString().padStart(2, '0')}</span>
            </div>
          </div>
        )}

        {/* "More Details" button beneath the countdown */}
        <div className="mt-4 flex justify-center relative z-10 font-sans">
          <button
            onClick={() => setShowPrizesDetails(!showPrizesDetails)}
            className="px-4 py-1.5 bg-black/35 hover:bg-black/55 text-white font-extrabold text-[11px] rounded-full border border-white/10 backdrop-blur-sm tracking-wide inline-flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-yellow-400" />
            <span>{showPrizesDetails ? "ዝርዝሮችን ደብቅ (Hide Details)" : "ዝርዝር ሽልማቶች (More Details)"}</span>
          </button>
        </div>

        {/* Expandable Weekly Tournament Prizes Detail Grid */}
        <AnimatePresence>
          {showPrizesDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="mt-4 w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-center overflow-hidden font-sans"
            >
              <h4 className="text-white text-xs font-black tracking-wider uppercase mb-3 text-yellow-300 flex items-center justify-center gap-1.5">
                <Trophy className="w-4 h-4 text-yellow-500 animate-bounce" fill="currentColor" />
                የሳምንቱ ከፍተኛ ደረጃዎች የገንዘብ ሽልማት
              </h4>
              <div className="grid grid-cols-5 gap-2 text-center">
                {[
                  { r: "1ኛ", p: "4,000" },
                  { r: "2ኛ", p: "3,300" },
                  { r: "3ኛ", p: "2,800" },
                  { r: "4ኛ", p: "2,300" },
                  { r: "5ኛ", p: "1,900" },
                  { r: "6ኛ", p: "1,600" },
                  { r: "7ኛ", p: "1,300" },
                  { r: "8ኛ", p: "1,100" },
                  { r: "9ኛ", p: "900" },
                  { r: "10ኛ", p: "800" }
                ].map((p, idx) => (
                  <div key={idx} className="bg-black/30 rounded-xl p-2 border border-white/5 flex flex-col justify-center items-center shadow-inner hover:border-yellow-500/30 transition-all">
                    <span className={`text-[10px] font-black ${
                      idx === 0 ? 'text-yellow-400' :
                      idx === 1 ? 'text-slate-200' :
                      idx === 2 ? 'text-orange-400' : 'text-slate-400'
                    }`}>{p.r}</span>
                    <span className="text-[11px] font-black text-emerald-400 tracking-tighter mt-1">{p.p} ብር</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Balance Card Section */}
      <div className="bg-white rounded-xl p-4 mb-4 flex items-center justify-between shadow-sm border border-[#e1ebf2]">
        <div className="flex items-center gap-3">
          <div className="bg-[#ff9233] p-2.5 rounded-2xl text-white shadow-orange-200 shadow-lg">
            <Wallet className="w-6 h-6" fill="currentColor" />
          </div>
          <div>
            <div className="text-[#899ca8] text-xs font-semibold tracking-wide">Balance</div>
            <div className="text-[#1e293b] text-xl font-bold mt-0.5">{balance} ETB</div>
          </div>
        </div>
        <div className="w-6 h-6 bg-[#22c55e] rounded-full flex items-center justify-center text-white">
          <X className="w-4 h-4 rotate-45 stroke-[4]" />
        </div>
      </div>

      {/* Main Table Headers */}
      <div className="grid grid-cols-5 gap-1 px-4 py-2.5 mb-1.5 text-[#1e293b] font-black text-[9px] uppercase tracking-wider bg-slate-100/50 rounded-t-xl mx-1">
        <div className="text-left pl-1">Stake</div>
        <div className="text-center">Status</div>
        <div className="text-center">Players</div>
        <div className="text-center">Prize</div>
        <div className="text-right pr-2">Action</div>
      </div>

      <div className="space-y-2 mb-5 relative px-1">
        {stakes.map((stake) => {
          const isBalanceInsufficient = balance < stake.amount;
          const currentPrize = calculatePrize(stake.amount, stake.players);
          
          // ጨዋታው ከተጀመረ ወይም ሰከንዱ ሲቆጥብ ሰማያዊው ፕላይ በነጭ ሆኖ ዲሴብል ይሁን
          // "ጭዋታው ከመጀመሩ በፊት... ዲሴብል ይሁን" -> usually joining is allowed during countdown.
          // But the user said: "ጭዋታው ከመጀመሩ በፊት ባለበት ሁኖ ምንጊዜም ሰከንዱ ቆጥሮ ሲጨርስ ወይንም ጭዋታው ሲጀምር ሰማያዊው ፕላይ በነጭ ሁኖ ዲሴብል ይሁን"
          // This is a bit ambiguous. Let's assume you can ONLY play when it's WAITING (not counting or playing)?
          // No, typically you join while counting.
          // Let's interpret "ዲሴብል ይሁን" as disabled when "PLAYING".
          const canJoin = stake.isCounting && !stake.isActiveGame && stake.countdown > 0;

          return (
            <div 
              key={stake.id} 
              className={`grid grid-cols-5 gap-1 items-center bg-white px-3 py-3 rounded-xl border border-[#e2eaf0] shadow-sm transition-all ${isBalanceInsufficient ? 'opacity-60' : ''}`}
            >
              <div className={`text-left font-black text-[14px] ${isBalanceInsufficient ? 'text-red-500' : 'text-[#1e293b]'}`}>
                {stake.amount}
              </div>

              <div className="text-center flex justify-center">
                 {stake.isActiveGame ? (
                   <span className="text-red-600 font-black text-[8px] animate-pulse bg-red-50 px-1 py-0.5 rounded-sm border border-red-100">PLAYING</span>
                 ) : (
                   <span className={`${stake.countdown <= 10 ? 'text-red-500' : 'text-amber-600'} font-black text-[11px] tabular-nums`}>
                     {stake.countdown}s
                   </span>
                 )}
              </div>

              <div className="text-center text-[#475569] font-black text-[12px]">
                 {stake.players}
              </div>

              <div className="text-center text-[#15803d] font-black text-[12px] italic">
                 {currentPrize}
              </div>
              
              <div className="flex justify-end pr-0.5">
                {stake.hasJoined && selectedNumbers.length > 0 ? (
                  <button 
                    onClick={() => onPlay(stake.amount)}
                    className="bg-[#2563eb] text-white font-black text-[10px] px-2.5 py-1.5 rounded-lg shadow-sm transition-all active:scale-95"
                  >
                    REJOIN
                  </button>
                ) : stake.isActiveGame ? (
                  // Game is running but user hasn't joined
                  <button 
                    disabled 
                    className="bg-white text-blue-400 border border-blue-100 font-black text-[10px] px-2.5 py-1.5 rounded-lg opacity-80 cursor-not-allowed uppercase"
                  >
                    Play
                  </button>
                ) : !canJoin ? (
                  // Counting down or transition
                  <button 
                    disabled 
                    className="bg-white text-blue-500 border border-blue-200 font-black text-[10px] px-2.5 py-1.5 rounded-lg opacity-80 cursor-not-allowed"
                  >
                    PLAY
                  </button>
                ) : (
                  // Ready to join
                  <button 
                    onClick={() => onPlay(stake.amount)}
                    className="bg-[#2563eb] text-white font-black text-[10px] px-2.5 py-1.5 rounded-lg shadow-sm transition-all active:scale-95"
                  >
                    PLAY
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3.5 mt-4">
        <button onClick={handleRefresh} disabled={isRefreshing} className="flex items-center justify-center gap-2 bg-[#ff9233] text-white font-extrabold text-[16px] py-3.5 rounded-xl transition-all active:scale-95">
          <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
        <button onClick={handleReload} className="flex items-center justify-center gap-2 bg-[#6366f1] text-white font-extrabold text-[16px] py-3.5 rounded-xl transition-all active:scale-95">
          <RotateCcw className="w-5 h-5" />
          Reload
        </button>
      </div>
    </div>
  );
};

interface RankingViewProps {
  timeLeft: { days: number; hours: number; minutes: number; seconds: number };
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentPage: number;
  setCurrentPage: (page: number | ((prev: number) => number)) => void;
  itemsPerPage: number;
  formatPhoneNumber: (index: number) => string;
}

// Global helper for leaderboards matching strict Ethiopian name & telephone mandates
const getLeaderboardData = (activeTab: string) => {
  const ethiopianNames = [
    "አማኑኤል", "ዮናስ", "ሳምራዊት", "ኪሩቤል", "ኤልያስ", 
    "መክሊት", "ዳዊት", "ሃና", "ትዕግስት", "ቲዮድሮስ", 
    "አበበ", "አልማዝ", "አስቴር", "በረከት", "ሰሎሞን", 
    "ጽዮን", "ዮሴፍ", "መዓዛ", "ታሪኩ", "ዘነበ", 
    "ገብሬ", "ህሊና", "መላኩ", "ሙሉነህ", "ረዲት", 
    "ሰናይት", "ፈይሳ", "ዘውዱ", "ጽጌ", "ኬይሮን"
  ];

  const count = activeTab === 'daily' ? 30 : activeTab === 'weekly' ? 20 : 10;
  
  const getMockPhone = (rank: number) => {
    const prefixDigit = rank % 3 === 0 ? "7" : "9";
    const lastTwo = ((15 + rank * 7) % 90 + 10).toString().padStart(2, '0');
    return `251${prefixDigit}••••••${lastTwo}`;
  };

  const getWins = (rank: number, tab: string) => {
    if (tab === 'daily') {
      const dailyWins = [
        42, 38, 35, 31, 29, 27, 25, 24, 22, 20,
        18, 17, 16, 15, 14, 13, 11, 10, 9, 8,
        7, 6, 6, 5, 4, 3, 3, 2, 2, 1
      ];
      return dailyWins[rank - 1] || 1;
    } else if (tab === 'weekly') {
      const weeklyWins = [
        285, 262, 240, 215, 190, 175, 160, 145, 130, 115,
        100, 92, 85, 76, 68, 55, 42, 30, 24, 18
      ];
      return weeklyWins[rank - 1] || 10;
    } else {
      const lastWeekWins = [310, 295, 270, 240, 210, 185, 165, 140, 115, 95];
      return lastWeekWins[rank - 1] || 80;
    }
  };

  const getPrize = (rank: number, tab: string) => {
    if (tab === 'daily') return null;
    const prizes = [4000, 3300, 2800, 2300, 1900, 1600, 1300, 1100, 900, 800];
    if (rank <= 10) {
      return prizes[rank - 1];
    }
    return null;
  };

  return Array.from({ length: count }, (_, i) => {
    const rank = i + 1;
    return {
      rank,
      name: ethiopianNames[i % ethiopianNames.length],
      phone: getMockPhone(rank),
      wins: getWins(rank, activeTab),
      prize: getPrize(rank, activeTab)
    };
  });
};

const RankingView = ({ 
  timeLeft, 
  activeTab, 
  setActiveTab, 
  currentPage, 
  setCurrentPage, 
  itemsPerPage 
}: RankingViewProps) => {
  const allLeaderboardData = getLeaderboardData(activeTab);
  const totalItems = allLeaderboardData.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const pageData = allLeaderboardData.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="min-h-screen pb-24 bg-[#0b0e14]">
      {/* 1. Static Banner */}
      <div className="w-full bg-indigo-950/40 py-2.5 border-b border-yellow-500/20 flex justify-center backdrop-blur-md">
        <span className="text-yellow-400 font-black text-[10px] uppercase tracking-[0.3em] px-4 animate-pulse">
          🏆 የዋንጫ BINGO የ 20,000 ብር አሸናፊዎች 🏆
        </span>
      </div>

      <div className="p-4">
        {/* 2. Grand Prize Pool Card */}
        <div className="bg-gradient-to-br from-[#1e293b] to-[#0f172a] rounded-[32px] p-6 border border-white/5 shadow-2xl relative overflow-hidden mb-6">
          <div className="absolute top-[-20%] right-[-10%] w-40 h-40 bg-indigo-500/10 rounded-full blur-[80px]"></div>
          
          <div className="flex justify-between items-start mb-6 relative z-10">
            <div>
              <h1 className="text-xl font-black text-white leading-tight">Weekly Grand<br/><span className="text-indigo-400">Prize Pool</span></h1>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Tournament Active</p>
            </div>
            <div className="bg-gradient-to-br from-yellow-400 to-amber-600 text-white font-black px-4 py-2 rounded-2xl shadow-xl shadow-yellow-500/20">
              20,000 ETB
            </div>
          </div>

          {/* Countdown UI */}
          <div className="grid grid-cols-4 gap-2 mb-2 font-mono relative z-10">
            {[
              { label: 'Days', val: timeLeft.days },
              { label: 'Hrs', val: timeLeft.hours },
              { label: 'Min', val: timeLeft.minutes },
              { label: 'Sec', val: timeLeft.seconds }
            ].map((t, idx) => (
              <div key={idx} className="text-center group">
                <div className="bg-white/5 rounded-2xl py-3 border border-white/5 backdrop-blur-xl group-hover:bg-white/10 transition-all">
                  <span className="text-xl font-black text-white tabular-nums">
                    {t.val.toString().padStart(2, '0')}
                  </span>
                </div>
                <p className="text-[8px] font-black text-slate-500 mt-2 uppercase tracking-widest">{t.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 3. TRANSITION DIVIDER */}
        <div className="flex items-center gap-4 mb-6 px-2">
          <div className="h-[1px] flex-1 bg-white/5"></div>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Live Rankings</span>
          <div className="h-[1px] flex-1 bg-white/5"></div>
        </div>

        {/* 4. TAB SELECTOR */}
        <div className="flex bg-white/5 backdrop-blur-xl p-1 rounded-2xl mb-4 border border-white/10">
          {[
            { id: 'daily', label: 'Daily (1-30)' },
            { id: 'weekly', label: 'Weekly (1-20)' },
            { id: 'lastWeek', label: 'Last Week (1-10)' }
          ].map((tab) => (
            <button 
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setCurrentPage(1); }}
              className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-300 ${
                activeTab === tab.id 
                  ? 'bg-indigo-600 text-white shadow-lg' 
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 5. INTEGRATED LEADERBOARD TABLE */}
        <div className="bg-white/[0.03] backdrop-blur-2xl rounded-[32px] border border-white/10 shadow-2xl overflow-hidden flex flex-col mb-4">
          {/* Table Head */}
          <div className="grid grid-cols-5 p-4 bg-white/[0.05] border-b border-white/5 text-[9px] font-black text-slate-400 uppercase tracking-wider items-center">
            <div className="text-center">ደረጃ</div>
            <div className="col-span-2">ተጫዋች</div>
            <div className="text-center">ያሸነፉት</div>
            <div className="text-right pr-4">ሽልማት</div>
          </div>
          
          <div className="divide-y divide-white/5 overflow-hidden">
            {pageData.map((player) => {
              const rank = player.rank;

              return (
                <div key={player.rank} className="grid grid-cols-5 px-4 py-3.5 items-center hover:bg-white/[0.02] transition-colors">
                  {/* Rank / ደረጃ */}
                  <div className="flex justify-center">
                    {rank <= 3 ? (
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-lg ${
                        rank === 1 ? 'bg-gradient-to-br from-yellow-300 to-amber-500 text-amber-900 border border-yellow-250' :
                        rank === 2 ? 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-800 border border-white/10' :
                        'bg-gradient-to-br from-orange-400 to-amber-700 text-orange-100 border border-orange-500/20'
                      }`}>
                        <Crown className="w-4 h-4 animate-pulse" fill="currentColor" />
                      </div>
                    ) : (
                      <span className="w-8 h-8 flex items-center justify-center text-[10px] font-black text-slate-500 bg-white/5 rounded-lg border border-white/5">
                        {rank}
                      </span>
                    )}
                  </div>

                  {/* Player Info (Phone on top, Name underneath: "ስም ከታች ስልክ በ251 ጨምሮ 4 ዲጂት") */}
                  <div className="col-span-2 min-w-0 pr-2">
                    <p className="text-[12px] font-mono font-bold text-white tracking-tight flex items-center gap-1">
                      <Phone className="w-2.5 h-2.5 text-indigo-400 shrink-0" />
                      {player.phone}
                    </p>
                    <p className="text-[10px] font-black text-indigo-200 mt-0.5 truncate pl-3.5">
                      {player.name}
                    </p>
                  </div>

                  {/* Wins / ያሸነፉት ብዛት */}
                  <div className="text-center">
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-teal-400 bg-teal-950/40 px-2 py-0.5 rounded-full border border-teal-500/10">
                      {player.wins} 🏆
                    </span>
                  </div>

                  {/* Prize / ሽልማት */}
                  <div className="text-right pr-4">
                    {player.prize ? (
                      <motion.span
                        animate={rank <= 3 ? { scale: [1, 1.03, 1] } : {}}
                        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                        className={`text-[12px] font-black italic tracking-tight ${
                          rank === 1 ? 'text-yellow-400 drop-shadow-[0_2px_4px_rgba(234,179,8,0.2)]' :
                          rank === 2 ? 'text-slate-300' :
                          rank === 3 ? 'text-orange-400' : 'text-indigo-300'
                        }`}
                      >
                        {player.prize.toLocaleString()} ETB
                      </motion.span>
                    ) : (
                      <span className="text-[11px] font-bold text-slate-600">—</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Removed Weekly Tournament Prizes Detail Grid from RankingView */}

        {/* 6. PAGINATION CONTROLS */}
        {totalPages > 0 && (
          <div className="flex items-center justify-between bg-white/[0.03] p-3 rounded-2xl border border-white/10 backdrop-blur-xl shadow-xl">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className={`p-2 rounded-xl border transition-all ${
                currentPage === 1 
                  ? 'opacity-15 bg-transparent text-slate-600 border-white/5 cursor-not-allowed' 
                  : 'bg-indigo-600 text-white border-indigo-500 active:scale-95 shadow-lg'
              }`}
            >
              <ChevronLeft className="w-5 h-5 stroke-[3]" />
            </button>

            <div className="text-center">
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-0.5">ደረጃ {startIndex + 1}-{Math.min(startIndex + itemsPerPage, totalItems)}</span>
            </div>

            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className={`p-2 rounded-xl border transition-all ${
                currentPage === totalPages 
                  ? 'opacity-15 bg-transparent text-slate-600 border-white/5 cursor-not-allowed' 
                  : 'bg-indigo-600 text-white border-indigo-500 active:scale-95 shadow-lg'
              }`}
            >
              <ChevronRight className="w-5 h-5 stroke-[3]" />
            </button>
          </div>
        )}

        {/* 7. BOTTOM MOTIVATIONAL CTA & PROMO */}
        <div className="mt-8 px-4 flex flex-col items-center gap-6">
          <div className="w-full bg-gradient-to-r from-indigo-900/50 to-slate-900/50 rounded-3xl p-6 text-center border border-indigo-500/20 shadow-2xl relative overflow-hidden group">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all duration-700"></div>
            <p className="text-lg font-black text-white leading-relaxed mb-3 relative z-10">
              በዋንጫ ቢንጎ የዋንጫ ባለቤት ይሁኑ
            </p>
            <div className="flex justify-center items-center gap-2 relative z-10">
              <Medal className="w-4 h-4 text-yellow-500" fill="currentColor" />
              <Crown className="w-6 h-6 text-amber-500" fill="currentColor" />
              <Medal className="w-4 h-4 text-yellow-500" fill="currentColor" />
            </div>
            <div className="mt-3 inline-block px-3 py-1 bg-indigo-500/10 rounded-full border border-indigo-500/10">
              <p className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.2em]">Become the Champion</p>
            </div>
          </div>

          <p className="text-[10px] font-bold text-slate-500 leading-relaxed max-w-[240px] mx-auto italic opacity-40 text-center">
            "Success is where preparation and opportunity meet. Be the next champion."
          </p>
        </div>
      </div>
    </div>
  );
};

interface RankingOverlayProps {
  showDetails: boolean;
  setShowDetails: (show: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentPage: number;
  setCurrentPage: (page: number | ((prev: number) => number)) => void;
  prizes: number[];
  itemsPerPage: number;
  formatPhoneNumber: (index: number) => string;
}

const RankingOverlay = ({
  showDetails,
  setShowDetails,
  activeTab,
  setActiveTab,
  currentPage,
  setCurrentPage,
  itemsPerPage
}: RankingOverlayProps) => {
  const allLeaderboardData = getLeaderboardData(activeTab);
  const totalItems = allLeaderboardData.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const pageData = allLeaderboardData.slice(startIndex, startIndex + itemsPerPage);

  return (
    <>
      {showDetails && (
        <div className="fixed inset-0 z-50 bg-[#0b0e14] flex flex-col font-sans selection:bg-none select-none">
          {/* 1. PROFESSIONAL MESH GRADIENT BACKGROUND */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-indigo-600/20 rounded-full blur-[120px]"></div>
            <div className="absolute top-[20%] -right-[10%] w-[40%] h-[40%] bg-blue-500/10 rounded-full blur-[100px]"></div>
            <div className="absolute -bottom-[10%] left-[20%] w-[60%] h-[50%] bg-purple-600/10 rounded-full blur-[120px]"></div>
          </div>

          <div className="relative z-10 flex flex-col h-full max-w-md mx-auto w-full px-5 pt-6 overflow-y-auto">
            {/* Header Section */}
            <div className="flex justify-between items-center mb-5 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-yellow-400 to-amber-600 rounded-xl shadow-lg">
                  <Trophy className="w-5 h-5 text-white" fill="currentColor" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-white tracking-tight">Elite Rankings</h2>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">Tournament Live</p>
                </div>
              </div>
              <button 
                onClick={() => setShowDetails(false)} 
                className="bg-white/5 hover:bg-white/10 p-2.5 rounded-full border border-white/10 backdrop-blur-md transition-all active:scale-95"
              >
                <X className="w-5 h-5 text-slate-300" />
              </button>
            </div>

            {/* 2. PREMIUM TAB SELECTOR */}
            <div className="flex bg-white/5 backdrop-blur-xl p-1 rounded-2xl mb-4 border border-white/10 shrink-0">
              {[
                { id: 'daily', label: 'Daily (1-30)' },
                { id: 'weekly', label: 'Weekly (1-20)' },
                { id: 'lastWeek', label: 'Last Week (1-10)' }
              ].map((tab) => (
                <button 
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); setCurrentPage(1); }}
                  className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-300 ${
                    activeTab === tab.id 
                      ? 'bg-indigo-600 text-white shadow-lg' 
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* 3. THE GLASS TABLE CONTAINER */}
            <div className="bg-white/[0.03] backdrop-blur-2xl rounded-[32px] border border-white/10 shadow-2xl overflow-hidden flex flex-col mb-4">
              {/* Table Head */}
              <div className="grid grid-cols-5 p-4 bg-white/[0.05] border-b border-white/5 text-[9px] font-black text-slate-400 uppercase tracking-wider items-center shrink-0">
                <div className="text-center">ደረጃ</div>
                <div className="col-span-2">ተጫዋች</div>
                <div className="text-center">ያሸነፉት</div>
                <div className="text-right pr-4">ሽልማት</div>
              </div>
              
              {/* Table Body (NO SCROLL, PAGINATION ONLY) */}
              <div className="divide-y divide-white/5 overflow-hidden">
                {pageData.map((player) => {
                  const rank = player.rank;

                  return (
                    <div key={player.rank} className="grid grid-cols-5 px-4 py-3.5 items-center hover:bg-white/[0.02] transition-colors">
                      {/* Rank / ደረጃ */}
                      <div className="flex justify-center">
                        {rank <= 3 ? (
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-lg ${
                            rank === 1 ? 'bg-gradient-to-br from-yellow-300 to-amber-500 text-amber-900 border border-yellow-250' :
                            rank === 2 ? 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-800 border border-white/10' :
                            'bg-gradient-to-br from-orange-400 to-amber-700 text-orange-100 border border-orange-500/20'
                          }`}>
                            <Crown className="w-4 h-4 animate-pulse" fill="currentColor" />
                          </div>
                        ) : (
                          <span className="w-8 h-8 flex items-center justify-center text-[10px] font-black text-slate-500 bg-white/5 rounded-lg border border-white/5">
                            {rank}
                          </span>
                        )}
                      </div>

                      {/* Player Info (Phone on top, Name underneath) */}
                      <div className="col-span-2 min-w-0 pr-2">
                        <p className="text-[12px] font-mono font-bold text-white tracking-tight flex items-center gap-1">
                          <Phone className="w-2.5 h-2.5 text-indigo-400 shrink-0" />
                          {player.phone}
                        </p>
                        <p className="text-[10px] font-black text-indigo-200 mt-0.5 truncate pl-3.5">
                          {player.name}
                        </p>
                      </div>

                      {/* Wins / ያሸነፉት ብዛት */}
                      <div className="text-center">
                        <span className="inline-flex items-center gap-1 text-[11px] font-black text-teal-400 bg-teal-950/40 px-2 py-0.5 rounded-full border border-teal-500/10">
                          {player.wins} 🏆
                        </span>
                      </div>

                      {/* Prize / ሽልማት */}
                      <div className="text-right pr-4">
                        {player.prize ? (
                          <motion.span
                            animate={rank <= 3 ? { scale: [1, 1.03, 1] } : {}}
                            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                            className={`text-[12px] font-black italic tracking-tight ${
                              rank === 1 ? 'text-yellow-400 drop-shadow-[0_2px_4px_rgba(234,179,8,0.2)]' :
                              rank === 2 ? 'text-slate-300' :
                              rank === 3 ? 'text-orange-400' : 'text-indigo-300'
                            }`}
                          >
                            {player.prize.toLocaleString()} ETB
                          </motion.span>
                        ) : (
                          <span className="text-[11px] font-bold text-slate-600">—</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Removed Weekly Tournament Prizes Detail Grid from RankingOverlay */}

            {/* 4. PREMIUM PAGINATION CONTROLS */}
            {totalPages > 0 && (
              <div className="mt-auto shrink-0 flex items-center justify-between bg-white/[0.03] p-3 rounded-2xl border border-white/10 backdrop-blur-xl mb-6 shadow-xl">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className={`p-2 rounded-xl border transition-all ${
                    currentPage === 1 
                      ? 'opacity-15 bg-transparent text-slate-600 border-white/5 cursor-not-allowed' 
                      : 'bg-indigo-600 text-white border-indigo-500 active:scale-95 shadow-lg'
                  }`}
                >
                  <ChevronLeft className="w-5 h-5 stroke-[3]" />
                </button>

                <div className="text-center">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-0.5">የደረጃ ክልል</span>
                  <span className="text-xs font-black text-white">
                    {startIndex + 1} - {Math.min(startIndex + itemsPerPage, totalItems)} <span className="text-slate-500">/ ከ {totalItems}</span>
                  </span>
                </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className={`p-2 rounded-xl border transition-all ${
                    currentPage === totalPages 
                      ? 'opacity-15 bg-transparent text-slate-600 border-white/5 cursor-not-allowed' 
                      : 'bg-indigo-600 text-white border-indigo-500 active:scale-95 shadow-lg'
                  }`}
                >
                  <ChevronRight className="w-5 h-5 stroke-[3]" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

  return (
    <div className="w-full min-h-screen relative flex flex-col">
      <div className="flex-1 overflow-y-auto">
        {activeView === 'games' ? (
          <GamesView 
            balance={balance}
            isRefreshing={isRefreshing}
            stakes={stakes}
            handleRefresh={handleRefresh}
            handleReload={handleReload}
            calculatePrize={calculatePrize}
            formatTimer={formatTimer}
            timeLeft={timeLeft}
            isSundayShowcase={isSundayShowcase}
            showcaseOffset={showcaseOffset}
            showPrizesDetails={showPrizesDetails}
            setShowPrizesDetails={setShowPrizesDetails}
            onPlay={(amount) => {
              const stake = stakes.find(s => s.amount === amount);
              // Only reset game state if we're joining a NEW game (not rejoining)
              if (stake && !stake.hasJoined) {
                setSelectedNumbers([]);
                setGameStatus("Ready");
                setCalledNumbers([]);
                setCurrentCall(null);
                setMarkedNumbers([]);
                setIsBanned(false);
                setWinMessage("");
                setWinnerData(null);
                setGameCountdown(stake.countdown);
                setTakenNumbers([]); // Reset for this specific session
                
                setStakes(prev => prev.map(s => 
                  s.amount === amount ? { ...s, hasJoined: true } : s
                ));
              }
              setCurrentStake(amount);
              setActiveView('game');
            }}
          />
        ) : activeView === 'ranking' ? (
          <RankingView 
            timeLeft={timeLeft}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            itemsPerPage={itemsPerPage}
            formatPhoneNumber={formatPhoneNumber}
          />
        ) : (
          <BingoGame 
            wallet={balance}
            setWallet={setBalance}
            currentStake={currentStake}
            onBack={handleBack}
            selectedNumbers={selectedNumbers}
            setSelectedNumbers={setSelectedNumbers}
            status={gameStatus}
            setStatus={setGameStatus}
            calledNumbers={calledNumbers}
            setCalledNumbers={setCalledNumbers}
            currentCall={currentCall}
            setCurrentCall={setCurrentCall}
            markedNumbers={markedNumbers}
            setMarkedNumbers={setMarkedNumbers}
            isBanned={isBanned}
            setIsBanned={setIsBanned}
            bannedCardNumbers={bannedCardNumbers}
            setBannedCardNumbers={setBannedCardNumbers}
            winMessage={winMessage}
            setWinMessage={setWinMessage}
            winnerData={winnerData}
            setWinnerData={setWinnerData}
            countdown={gameCountdown}
            setCountdown={setGameCountdown}
            takenNumbers={takenNumbers}
            setTakenNumbers={setTakenNumbers}
            playersCount={takenNumbers.length + selectedNumbers.length}
            prizeAmount={calculatePrize(currentStake, takenNumbers.length + selectedNumbers.length)}
            onReload={handleReload}
          />
        )}
      </div>

      <RankingOverlay 
        showDetails={showDetails}
        setShowDetails={setShowDetails}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        prizes={prizes}
        itemsPerPage={itemsPerPage}
        formatPhoneNumber={formatPhoneNumber}
      />

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#e2eaf0] py-2 px-6 flex justify-around items-center z-40 w-full shadow-[0_-4px_10px_rgba(0,0,0,0.02)]">
        <button 
          disabled={activeView === 'game'}
          onClick={() => {
            setActiveView('games');
          }}
          className={`flex flex-col items-center gap-1 transition-all ${
            activeView === 'games' ? 'text-blue-600' : 
            activeView === 'game' ? 'text-gray-300 cursor-not-allowed opacity-50' : 'text-gray-400'
          }`}
        >
          <Gamepad2 className={`w-6 h-6 ${activeView === 'games' ? 'fill-blue-50' : ''}`} />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Games</span>
        </button>
        
        <button 
          disabled={activeView === 'game'}
          onClick={() => {
            setActiveView('ranking');
          }}
          className={`flex flex-col items-center gap-1 transition-all ${
            activeView === 'ranking' ? 'text-indigo-600' : 
            activeView === 'game' ? 'text-gray-300 cursor-not-allowed opacity-50' : 'text-gray-400'
          }`}
        >
          <Trophy className={`w-6 h-6 ${activeView === 'ranking' ? 'fill-indigo-50' : ''}`} />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Ranking</span>
        </button>
      </nav>

      <style dangerouslySetInnerHTML={{ __html: `
        /* Custom styles if needed */
      `}} />
    </div>
  );
}
const tg = window.Telegram?.WebApp;
tg?.ready(); // ዝግጁ ነኝ ለ Telegram ይነግራል
const user = tg?.initDataUnsafe?.user;
// user.id, user.first_name, user.username...