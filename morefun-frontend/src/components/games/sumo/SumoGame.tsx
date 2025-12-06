import React, { useEffect, useState, useRef, useCallback } from 'react';
import io from 'socket.io-client';
import { ethers } from 'ethers';
import { Timer, Trophy, TrendingDown, TrendingUp, Play, Wallet, ExternalLink, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';
import { useWallet } from '../../../context/WalletContext';

const BACKEND_URL = 'http://localhost:3001/sumo';

const CHAIN_CONFIG = {
  chainId: 43522,
  chainIdHex: '0xAA02',
  chainName: 'Insectarium Testnet',
  rpcUrl: 'https://rpc.insectarium.memecore.net',
  symbol: 'M',
};

const RESULT_RECORD_ADDRESS = '0xFab977091c09cB67A478c824C427b1351Fb204B7';
const SENSITIVITY_MULTIPLIER = 30;

const customStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Rajdhani:wght@400;600;700&display=swap');
  
  .font-display { font-family: 'Orbitron', sans-serif; }
  .font-mono { font-family: 'Rajdhani', monospace; }
  
  .scanline {
    background: linear-gradient(to bottom, transparent 50%, rgba(0, 255, 157, 0.03) 51%);
    background-size: 100% 4px;
    animation: scanline 8s linear infinite;
    pointer-events: none;
    position: fixed;
    inset: 0;
    z-index: 50;
  }

  .grid-bg {
    background-size: 50px 50px;
    background-image: linear-gradient(to right, rgba(0, 255, 157, 0.03) 1px, transparent 1px),
                      linear-gradient(to bottom, rgba(0, 255, 157, 0.03) 1px, transparent 1px);
  }

  .clip-path-button {
    clip-path: polygon(8% 0, 100% 0, 100% 85%, 92% 100%, 0 100%, 0 15%);
  }
  
  .text-glow { text-shadow: 0 0 20px currentColor; }
  .text-glow-strong { text-shadow: 0 0 40px currentColor, 0 0 80px currentColor; }

  .wrestler-float { animation: float 3s ease-in-out infinite; }
  .wrestler-battle { animation: battle-stance 0.3s ease-in-out infinite; }
  .wrestler-pushing { animation: pushing 0.15s ease-in-out infinite; }
  .wrestler-pushed { animation: pushed 0.2s ease-in-out infinite; }
  .wrestler-falling { animation: falling 0.8s ease-in forwards; }
  .wrestler-victory { animation: victory 0.5s ease-out; }

  @keyframes float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-10px); }
  }
  
  @keyframes battle-stance {
    0%, 100% { transform: translateY(0) scale(1); }
    50% { transform: translateY(-3px) scale(1.02); }
  }
  
  @keyframes pushing {
    0%, 100% { transform: translateX(0) scale(1.05); }
    50% { transform: translateX(12px) scale(1.1); }
  }
  
  @keyframes pushed {
    0%, 100% { transform: translateX(0) scale(0.95); }
    50% { transform: translateX(-8px) scale(0.92); }
  }
  
  @keyframes falling {
    0% { transform: translateY(0) rotate(0deg) scale(1); opacity: 1; }
    50% { transform: translateY(50px) rotate(25deg) scale(0.9); opacity: 0.7; }
    100% { transform: translateY(150px) rotate(60deg) scale(0.7); opacity: 0.2; }
  }
  
  @keyframes victory {
    0% { transform: scale(1); }
    50% { transform: scale(1.3) translateY(-20px); }
    100% { transform: scale(1.1); }
  }

  @keyframes scanline {
    0% { background-position: 0 0; }
    100% { background-position: 0 100%; }
  }

  @keyframes shake {
    0%, 100% { transform: rotate(0deg); }
    25% { transform: rotate(5deg); }
    75% { transform: rotate(-5deg); }
  }
  
  @keyframes pulse-glow {
    0%, 100% { box-shadow: 0 0 20px rgba(0, 255, 157, 0.3); }
    50% { box-shadow: 0 0 40px rgba(0, 255, 157, 0.6); }
  }
  
  @keyframes countdown {
    0% { transform: scale(1.5); opacity: 1; }
    100% { transform: scale(1); opacity: 0.8; }
  }
  
  @keyframes ring-shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-15px); }
    75% { transform: translateX(15px); }
  }
  
  @keyframes dust-cloud {
    0% { transform: scale(0); opacity: 1; }
    100% { transform: scale(4); opacity: 0; }
  }
  
  @keyframes impact-wave {
    0% { transform: scale(0); opacity: 1; }
    100% { transform: scale(3); opacity: 0; }
  }
  
  .animate-shake { animation: shake 0.5s infinite; }
  .animate-pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
  .animate-countdown { animation: countdown 1s ease-out; }
  .animate-ring-shake { animation: ring-shake 0.4s ease-in-out; }
  .animate-dust { animation: dust-cloud 0.6s ease-out forwards; }
  .animate-impact { animation: impact-wave 0.5s ease-out forwards; }
  
  .plasma-card {
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(0, 255, 157, 0.2);
  }
  
  .plasma-border { border-color: rgba(255, 255, 255, 0.1); }
`;

interface SumoWrestlerProps {
  color: string;
  isFlipped?: boolean;
  isPushing?: boolean;
  isPushed?: boolean;
  isIdle?: boolean;
  isFalling?: boolean;
  isVictory?: boolean;
  intensity?: number;
}

const SumoWrestler = ({ 
  color, isFlipped, isPushing, isPushed, isIdle, isFalling, isVictory, intensity = 0 
}: SumoWrestlerProps) => {
  const armAngle = isPushing ? -25 - (intensity * 35) : isPushed ? 20 + (intensity * 25) : 0;
  const bodyLean = isPushing ? 8 + (intensity * 15) : isPushed ? -8 - (intensity * 12) : 0;
  const armExtension = isPushing ? 20 + (intensity * 30) : 0;
  
  const getAnimationClass = () => {
    if (isFalling) return 'wrestler-falling';
    if (isVictory) return 'wrestler-victory';
    if (isIdle) return 'wrestler-float';
    if (isPushing) return 'wrestler-pushing';
    if (isPushed) return 'wrestler-pushed';
    return 'wrestler-battle';
  };
  
  return (
    <div 
      className={`relative transition-transform duration-100 ${getAnimationClass()}`}
      style={{ transform: isFlipped ? 'scaleX(-1)' : 'none' }}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-2xl"
        style={{ filter: isPushing ? `drop-shadow(0 0 30px ${color})` : isFalling ? 'grayscale(60%) brightness(0.7)' : 'none' }}>
        
        {isPushed && intensity > 0.3 && (
          <>
            <circle cx="35" cy="25" r="3" fill="#87CEEB" className="animate-pulse" />
            <circle cx="40" cy="20" r="2" fill="#87CEEB" className="animate-pulse" />
            <circle cx="32" cy="30" r="2" fill="#87CEEB" className="animate-pulse" />
          </>
        )}
        
        {isPushing && intensity > 0.3 && (
          <g>
            <line x1="100" y1="30" x2="118" y2="25" stroke={color} strokeWidth="3" opacity={intensity} />
            <line x1="100" y1="40" x2="120" y2="40" stroke={color} strokeWidth="3" opacity={intensity} />
            <line x1="100" y1="50" x2="118" y2="55" stroke={color} strokeWidth="3" opacity={intensity} />
          </g>
        )}
        
        {isVictory && (
          <g>
            <text x="50" y="-5" textAnchor="middle" fontSize="24">🏆</text>
            <circle cx="50" cy="50" r="50" fill="none" stroke={color} strokeWidth="4" opacity="0.6" className="animate-ping" />
          </g>
        )}
        
        <g transform={`translate(10, 15) rotate(${isFalling ? 40 : bodyLean}, 50, 50)`}>
          <path d="M35 75 Q 22 98 12 98" stroke="#E0AC69" strokeWidth="16" fill="none" strokeLinecap="round" />
          <path d="M65 75 Q 78 98 88 98" stroke="#E0AC69" strokeWidth="16" fill="none" strokeLinecap="round" />
          
          <ellipse cx="50" cy="55" rx="38" ry="32" fill="#E0AC69" />
          
          <path d="M22 60 Q 50 82 78 60 L 78 48 Q 50 70 22 48 Z" fill={color} />
          <rect x="40" y="58" width="20" height="26" fill={color} rx="3" />
          
          <g transform={`rotate(${-armAngle * 0.5}, 28, 45)`}>
            <path d={`M28 45 Q ${8 - armExtension * 0.4} 45 ${6 - armExtension * 0.6} 22`}
              stroke="#E0AC69" strokeWidth="14" fill="none" strokeLinecap="round" />
            <circle cx={6 - armExtension * 0.6} cy={22} r="8" fill="#E0AC69" />
          </g>
          
          <g transform={`rotate(${armAngle}, 72, 45)`}>
            <path d={`M72 45 Q ${94 + armExtension} 45 ${96 + armExtension} 32`}
              stroke="#E0AC69" strokeWidth="14" fill="none" strokeLinecap="round" />
            <ellipse cx={98 + armExtension} cy={30} rx={isPushing ? 10 : 8} ry={8} fill="#E0AC69" />
            {isPushing && (
              <g transform={`translate(${98 + armExtension}, 30)`}>
                <line x1="0" y1="-6" x2="8" y2="-8" stroke="#E0AC69" strokeWidth="4" strokeLinecap="round" />
                <line x1="0" y1="0" x2="10" y2="0" stroke="#E0AC69" strokeWidth="4" strokeLinecap="round" />
                <line x1="0" y1="6" x2="8" y2="8" stroke="#E0AC69" strokeWidth="4" strokeLinecap="round" />
              </g>
            )}
          </g>
          
          <circle cx="50" cy="20" r="18" fill="#E0AC69" />
          <path d="M34 16 Q 50 -8 66 16 Z" fill="#1a1a1a" />
          <ellipse cx="50" cy="6" r="6" ry="5" fill="#1a1a1a" />
          
          <path d={isPushing ? "M40 14 L45 11" : isPushed || isFalling ? "M40 11 L45 14" : "M40 13 L45 13"} 
            stroke="#1a1a1a" strokeWidth="2.5" strokeLinecap="round" />
          <path d={isPushing ? "M55 11 L60 14" : isPushed || isFalling ? "M55 14 L60 11" : "M55 13 L60 13"} 
            stroke="#1a1a1a" strokeWidth="2.5" strokeLinecap="round" />
          
          <ellipse cx="43" cy="18" rx={isPushing || isVictory ? 4 : 3} ry={isFalling ? 4 : 3} fill="#1a1a1a" />
          <ellipse cx="57" cy="18" rx={isPushing || isVictory ? 4 : 3} ry={isFalling ? 4 : 3} fill="#1a1a1a" />
          
          {isVictory ? (
            <path d="M42 28 Q 50 36 58 28" stroke="#1a1a1a" strokeWidth="2.5" fill="none" />
          ) : isPushing ? (
            <path d="M43 28 Q 50 34 57 28" stroke="#1a1a1a" strokeWidth="2.5" fill="none" />
          ) : isPushed || isFalling ? (
            <ellipse cx="50" cy="30" rx="5" ry="4" fill="#1a1a1a" />
          ) : (
            <path d="M44 27 Q 50 24 56 27" stroke="#1a1a1a" strokeWidth="2" fill="none" />
          )}
          
          {(isPushing || isPushed || isFalling) && intensity > 0.2 && (
            <>
              <circle cx="36" cy="24" r="5" fill="#FF6B6B" opacity={0.4 + intensity * 0.4} />
              <circle cx="64" cy="24" r="5" fill="#FF6B6B" opacity={0.4 + intensity * 0.4} />
            </>
          )}
        </g>
      </svg>
    </div>
  );
};

const DustCloud = ({ side }: { side: 'left' | 'right' }) => (
  <div className={`absolute bottom-0 ${side === 'left' ? '-left-10' : '-right-10'} flex gap-3`}>
    {[...Array(8)].map((_, i) => (
      <div key={i} className="w-12 h-12 rounded-full bg-amber-300/40 animate-dust"
        style={{ animationDelay: `${i * 0.08}s` }} />
    ))}
  </div>
);

const ImpactEffect = ({ intensity }: { intensity: number }) => (
  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
    <div 
      className="text-8xl animate-shake"
      style={{ opacity: Math.min(intensity * 1.5, 1) }}
    >
      💥
    </div>
    {intensity > 0.5 && (
      <>
        <div className="absolute w-32 h-32 border-4 border-yellow-400/50 rounded-full animate-impact" />
        <div className="absolute w-24 h-24 border-4 border-orange-400/50 rounded-full animate-impact" style={{ animationDelay: '0.1s' }} />
      </>
    )}
  </div>
);

type UserGameState = 'IDLE' | 'COUNTDOWN' | 'PLAYING' | 'ENDING' | 'RESULT';

export default function SumoGame() {
  const { connectWallet, account, balance, isConnected } = useWallet();
  
  const [userGameState, setUserGameState] = useState<UserGameState>('IDLE');
  const [position, setPosition] = useState(0);
  const [velocity, setVelocity] = useState(0);
  const [winner, setWinner] = useState<'RED' | 'GREEN' | null>(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [countdown, setCountdown] = useState(0);
  
  const [isEntered, setIsEntered] = useState(false);
  const [myBet, setMyBet] = useState<'RED' | 'GREEN' | null>(null);
  const [selectedSide, setSelectedSide] = useState<'RED' | 'GREEN' | null>(null);
  const [betAmount, setBetAmount] = useState(100);
  const [impactIntensity, setImpactIntensity] = useState(0);
  
  const [resultTxHash, setResultTxHash] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const socketRef = useRef<any>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const positionRef = useRef(0);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  useEffect(() => {
    const handleResize = () => {
      const scaleX = window.innerWidth / 1920;
      const scaleY = window.innerHeight / 1080;
      setScale(Math.max(Math.min(scaleX, scaleY, 1), 0.3));
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const styleSheet = document.createElement("style");
    styleSheet.innerText = customStyles;
    document.head.appendChild(styleSheet);

    socketRef.current = io(BACKEND_URL);

    socketRef.current.on('game_update', (data: any) => {
      const amplifiedPosition = Math.max(-100, Math.min(100, data.position * SENSITIVITY_MULTIPLIER));
      setPosition(amplifiedPosition);
      setVelocity(data.velocity || 0);
      setImpactIntensity(Math.min(Math.abs(data.velocity || 0) / 2, 1));
    });

    return () => {
      document.head.removeChild(styleSheet);
      if (socketRef.current) socketRef.current.disconnect();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const ensureCorrectNetwork = async (): Promise<boolean> => {
    if (!window.ethereum) return false;
    
    try {
      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      
      if (chainId !== CHAIN_CONFIG.chainIdHex) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: CHAIN_CONFIG.chainIdHex }],
          });
        } catch (switchError: any) {
          if (switchError.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{
                chainId: CHAIN_CONFIG.chainIdHex,
                chainName: CHAIN_CONFIG.chainName,
                rpcUrls: [CHAIN_CONFIG.rpcUrl],
                nativeCurrency: {
                  name: CHAIN_CONFIG.symbol,
                  symbol: CHAIN_CONFIG.symbol,
                  decimals: 18,
                },
              }],
            });
          } else {
            throw switchError;
          }
        }
      }
      return true;
    } catch (error) {
      console.error('Network switch error:', error);
      return false;
    }
  };

  const submitResultToChain = useCallback(async (finalPosition: number, finalWinner: 'RED' | 'GREEN'): Promise<string | null> => {
    if (!window.ethereum || !account) {
      console.log('No wallet connected');
      return null;
    }
    
    try {
      setIsSubmitting(true);
      setSubmitError(null);
      
      const networkOk = await ensureCorrectNetwork();
      if (!networkOk) {
        setSubmitError('Failed to switch network');
        return null;
      }
      
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      
      const tx = await signer.sendTransaction({
        to: RESULT_RECORD_ADDRESS,
        value: ethers.parseEther('0.0001'),
      });
      
      console.log('Result TX sent:', tx.hash);
      setResultTxHash(tx.hash);
      
      await tx.wait();
      console.log('Result TX confirmed');
      
      return tx.hash;
      
    } catch (error: any) {
      console.error('Submit error:', error);
      if (error.code === 'ACTION_REJECTED' || error.code === 4001) {
        setSubmitError('Transaction rejected');
      } else {
        setSubmitError('Failed to submit result');
      }
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, [account]);

  const endGame = useCallback(async () => {
    console.log('Game ending, position:', positionRef.current);
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    setUserGameState('ENDING');
    
    const finalPosition = positionRef.current;
    const finalWinner: 'RED' | 'GREEN' = finalPosition > 0 ? 'GREEN' : 'RED';
    
    console.log('Winner:', finalWinner, 'Position:', finalPosition);
    
    setTimeout(async () => {
      setWinner(finalWinner);
      setUserGameState('RESULT');
      
      if (isConnected && account) {
        console.log('Submitting result to chain...');
        await submitResultToChain(finalPosition, finalWinner);
      }
    }, 1500);
  }, [isConnected, account, submitResultToChain]);

  const beginBattle = useCallback(() => {
    console.log('Battle starting!');
    
    setUserGameState('PLAYING');
    setPosition(0);
    positionRef.current = 0;
    setVelocity(0);
    setTimeLeft(30);
    setWinner(null);
    setImpactIntensity(0);
    setResultTxHash(null);
    setSubmitError(null);
    
    socketRef.current?.emit('start_personal_game', { 
      side: selectedSide, 
      amount: betAmount,
    });
    
    let time = 30;
    
    timerRef.current = setInterval(() => {
      time -= 1;
      setTimeLeft(time);
      
      if (time <= 0) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        endGame();
      }
    }, 1000);
  }, [selectedSide, betAmount, endGame]);

  const startGame = useCallback(() => {
    if (!selectedSide) return;
    
    setMyBet(selectedSide);
    setUserGameState('COUNTDOWN');
    setCountdown(3);
    
    let count = 3;
    const countdownInterval = setInterval(() => {
      count -= 1;
      setCountdown(count);
      
      if (count <= 0) {
        clearInterval(countdownInterval);
        beginBattle();
      }
    }, 1000);
  }, [selectedSide, beginBattle]);

  const handleManualSubmit = async () => {
    if (!winner || !myBet) return;
    await submitResultToChain(position, winner);
  };
  
  const resetGame = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    setUserGameState('IDLE');
    setSelectedSide(null);
    setMyBet(null);
    setPosition(0);
    positionRef.current = 0;
    setVelocity(0);
    setWinner(null);
    setTimeLeft(30);
    setCountdown(0);
    setImpactIntensity(0);
    setResultTxHash(null);
    setSubmitError(null);
  }, []);

  const handleEnter = () => setIsEntered(true);

  // 🎨 진입 화면 - VERTEX 스타일
  if (!isEntered) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-black text-white overflow-hidden relative">
        {/* 배경 */}
        <div className="fixed inset-0 bg-black"></div>
        <div className="fixed inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-plasma-accent/20 via-transparent to-transparent animate-pulse pointer-events-none"></div>
        <div className="fixed inset-0 grid-bg opacity-10"></div>
        <div className="scanline"></div>

        {/* 컨텐츠 */}
        <div className="z-10 text-center space-y-8 px-4">
          <h1 className="text-8xl md:text-9xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-plasma-danger via-white to-plasma-accent font-display">
            SUMO BATTLE
          </h1>
          <p className="text-xl text-plasma-accent/70 font-mono tracking-widest uppercase">
            BTC/USDT Real-time Pressure Engine
          </p>
          <p className="text-sm text-plasma-muted font-mono">
            Results recorded on Insectarium Testnet
          </p>
          <button
            onClick={handleEnter}
            className="group px-12 py-6 bg-plasma-accent hover:bg-green-400 text-black font-black text-2xl tracking-wider transition-all clip-path-button shadow-[0_0_40px_rgba(0,255,157,0.5)] hover:shadow-[0_0_60px_rgba(0,255,157,0.7)] active:scale-95"
          >
            ENTER ARENA
          </button>
        </div>
      </div>
    );
  }

  // 🎨 IDLE - VERTEX 스타일 적용
  if (userGameState === 'IDLE') {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-black text-white overflow-hidden relative">
        <div className="fixed inset-0 bg-black"></div>
        <div className="fixed inset-0 grid-bg opacity-10"></div>
        <div className="scanline"></div>

        <div style={{ transform: `scale(${scale})`, width: '600px' }} className="origin-center">
          <div className="plasma-card p-8 space-y-6">
            {/* 타이틀 */}
            <h1 className="text-5xl font-black text-center font-display text-transparent bg-clip-text bg-gradient-to-r from-plasma-danger to-plasma-accent">
              SUMO BATTLE
            </h1>

            {/* 지갑 연결 */}
            <div className="space-y-3">
              {!isConnected ? (
                <button
                  onClick={connectWallet}
                  className="w-full py-4 bg-plasma-accent hover:bg-green-400 text-black font-bold text-lg flex items-center justify-center gap-2 transition-all clip-path-button shadow-[0_0_20px_rgba(0,255,157,0.4)]"
                >
                  <Wallet size={24} />
                  Connect Wallet
                </button>
              ) : (
                <div className="plasma-card p-4 border border-plasma-accent/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-plasma-muted text-sm font-mono">CONNECTED</span>
                    <span className="text-plasma-accent text-sm flex items-center gap-1 font-mono">
                      <span className="w-2 h-2 bg-plasma-accent rounded-full animate-pulse"></span>
                      INSECTARIUM
                    </span>
                  </div>
                  <div className="font-mono text-plasma-accent text-sm mb-2">
                    {account?.slice(0, 6)}...{account?.slice(-4)}
                  </div>
                  <div className="text-3xl font-black text-white font-mono">
                    {balance} <span className="text-plasma-accent text-xl">M</span>
                  </div>
                </div>
              )}
            </div>

            {/* 사이드 선택 */}
            <div className="space-y-3">
              <h3 className="text-center text-plasma-accent font-display text-2xl font-bold tracking-wider">
                SELECT SIDE
              </h3>

              {/* 베팅 금액 */}
              <div className="plasma-card p-4">
                <label className="text-plasma-muted text-xs font-bold font-mono tracking-widest">WAGER</label>
                <div className="flex items-center gap-2 mt-2">
                  <input 
                    type="number" 
                    value={betAmount} 
                    onChange={(e) => setBetAmount(Math.max(0, Number(e.target.value)))}
                    className="bg-transparent w-full text-4xl font-black text-white outline-none font-mono text-right" 
                  />
                  <span className="text-plasma-accent text-2xl font-black font-display">M</span>
                </div>
              </div>

              {/* 버튼들 */}
              <div className="flex gap-3">
                <button 
                  className={`flex-1 py-6 border-2 font-display font-black text-xl flex flex-col items-center gap-2 transition-all clip-path-button ${
                    selectedSide === 'RED' 
                      ? 'bg-plasma-danger border-plasma-danger text-white shadow-[0_0_30px_rgba(255,42,109,0.5)]' 
                      : 'bg-plasma-danger/10 border-plasma-danger text-plasma-danger hover:bg-plasma-danger/20'
                  }`}
                  onClick={() => setSelectedSide(prev => prev === 'RED' ? null : 'RED')}
                >
                  <TrendingDown className="w-8 h-8" />
                  <span>SHORT</span>
                </button>
                
                <button 
                  className={`flex-1 py-6 border-2 font-display font-black text-xl flex flex-col items-center gap-2 transition-all clip-path-button ${
                    selectedSide === 'GREEN' 
                      ? 'bg-plasma-accent border-plasma-accent text-black shadow-[0_0_30px_rgba(0,255,157,0.5)]' 
                      : 'bg-plasma-accent/10 border-plasma-accent text-plasma-accent hover:bg-plasma-accent/20'
                  }`}
                  onClick={() => setSelectedSide(prev => prev === 'GREEN' ? null : 'GREEN')}
                >
                  <TrendingUp className="w-8 h-8" />
                  <span>LONG</span>
                </button>
              </div>

              {/* 시작 버튼 */}
              <button 
                onClick={startGame} 
                disabled={!selectedSide}
                className={`w-full py-5 font-black text-2xl clip-path-button flex items-center justify-center gap-3 font-display ${
                  selectedSide
                    ? 'bg-plasma-accent hover:bg-green-400 text-black shadow-[0_0_40px_rgba(0,255,157,0.5)] hover:shadow-[0_0_60px_rgba(0,255,157,0.7)] active:scale-95' 
                    : 'bg-black/80 border border-plasma-muted text-plasma-muted cursor-not-allowed'
                }`}
              >
                <Play className="w-6 h-6" fill="currentColor" />
                START BATTLE
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 🎨 RESULT - VERTEX 스타일
  if (userGameState === 'RESULT') {
    const didWin = myBet === winner;
    
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-black text-white overflow-hidden relative">
        <div className="fixed inset-0 bg-black"></div>
        <div className="fixed inset-0 grid-bg opacity-10"></div>
        <div className="scanline"></div>

        <div style={{ transform: `scale(${scale})` }} className="origin-center flex flex-col items-center">
          <Trophy className="w-40 h-40 mb-8 animate-bounce text-yellow-400 drop-shadow-[0_0_50px_gold]" />
          
          <h2 className={`text-8xl font-black font-display mb-8 text-glow-strong ${
            winner === 'RED' ? 'text-plasma-danger' : 'text-plasma-accent'
          }`}>
            {winner === 'RED' ? 'SHORT WINS!' : 'LONG WINS!'}
          </h2>

          {myBet && (
            <div className={`text-4xl font-bold mb-12 px-12 py-6 border-4 font-display clip-path-button ${
              didWin
                ? 'border-plasma-accent text-plasma-accent bg-plasma-accent/10 shadow-[0_0_40px_rgba(0,255,157,0.4)]' 
                : 'border-plasma-danger text-plasma-danger bg-plasma-danger/10 shadow-[0_0_40px_rgba(255,42,109,0.4)]'
            }`}>
              {didWin ? `🏆 YOU WIN! +${betAmount} M` : `💀 YOU LOSE -${betAmount} M`}
            </div>
          )}

          <button 
            onClick={resetGame}
            className="px-16 py-6 font-black text-3xl bg-plasma-accent hover:bg-green-400 text-black transition-all flex items-center justify-center gap-3 clip-path-button shadow-[0_0_40px_rgba(0,255,157,0.5)] hover:shadow-[0_0_60px_rgba(0,255,157,0.7)] active:scale-95 font-display"
          >
            <RefreshCw className="w-8 h-8" />
            PLAY AGAIN
          </button>

          {isConnected && (
            <div className="mt-8 plasma-card p-4 border border-plasma-accent/30 text-sm max-w-md">
              <div className="text-xs text-plasma-muted mb-2 font-mono tracking-wider">ON-CHAIN RECORD</div>
              
              {isSubmitting && (
                <div className="flex items-center gap-2 text-yellow-400 font-mono">
                  <div className="w-4 h-4 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                  Submitting...
                </div>
              )}
              
              {resultTxHash && !isSubmitting && (
                <div className="flex items-center gap-2 text-plasma-accent font-mono">
                  <CheckCircle size={16} />
                  <a 
                    href={`https://explorer.insectarium.memecore.net/tx/${resultTxHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline flex items-center gap-1"
                  >
                    {resultTxHash.slice(0, 12)}...
                    <ExternalLink size={14} />
                  </a>
                </div>
              )}
              
              {submitError && (
                <div className="flex items-center gap-2 text-plasma-danger font-mono">
                  <AlertCircle size={16} />
                  {submitError}
                  <button onClick={handleManualSubmit} className="ml-2 text-plasma-accent hover:underline">
                    Retry
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 🎨 COUNTDOWN + PLAYING + ENDING
  const RING_WIDTH = 1000;
  const MAX_OFFSET = RING_WIDTH * 0.35;
  
  const wrestlerOffset = (position / 100) * MAX_OFFSET;
  
  const redWrestlerX = wrestlerOffset;
  const greenWrestlerX = wrestlerOffset;
  
  const redIsPushing = velocity < -0.2;
  const greenIsPushing = velocity > 0.2;
  
  const redIsFalling = userGameState === 'ENDING' && position > 0;
  const greenIsFalling = userGameState === 'ENDING' && position < 0;
  const redIsVictory = userGameState === 'RESULT' && winner === 'RED';
  const greenIsVictory = userGameState === 'RESULT' && winner === 'GREEN';

  const isGameActive = userGameState === 'PLAYING';
  const isEnding = userGameState === 'ENDING';

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-black text-white overflow-hidden relative">
      <div className="fixed inset-0 bg-black"></div>
      <div className="fixed inset-0 grid-bg opacity-10"></div>
      <div className="scanline"></div>

      <div 
        style={{ transform: `scale(${scale})`, width: '1920px', height: '1080px' }} 
        className="flex items-center justify-center origin-center relative"
      >
        <div className={`relative w-full h-full flex items-center justify-center ${
          isEnding ? 'animate-ring-shake' : ''
        }`}>
          
          {/* 타이머 */}
          {(isGameActive || isEnding) && (
            <div className="absolute top-12 left-1/2 -translate-x-1/2 z-30">
              <div className={`font-mono text-8xl font-black flex items-center gap-4 font-display ${
                timeLeft <= 5 ? 'text-plasma-danger text-glow animate-pulse' : 'text-white'
              }`}>
                <Timer size={70} />
                {timeLeft}
              </div>
            </div>
          )}

          {/* 스모 링 */}
          <div className="absolute w-[1000px] h-[1000px] rounded-full border-[14px] border-amber-800 bg-gradient-to-br from-amber-200 via-amber-100 to-amber-200 shadow-[0_0_120px_rgba(217,119,6,0.5)_inset,_0_35px_90px_rgba(0,0,0,0.7)] flex items-center justify-center">
            <div className="absolute w-[75%] h-[75%] rounded-full border-[7px] border-amber-700/60"></div>
            <div className="absolute h-full w-[7px] bg-gradient-to-b from-transparent via-red-700 to-transparent"></div>
            
            <div className="absolute -left-28 top-1/2 -translate-y-1/2 text-red-600/60 font-black text-5xl -rotate-90 font-display">OUT</div>
            <div className="absolute -right-28 top-1/2 -translate-y-1/2 text-red-600/60 font-black text-5xl rotate-90 font-display">OUT</div>
            
            <div className="absolute left-[10%] top-1/2 -translate-y-1/2 text-plasma-danger/30 font-black text-3xl font-display">SHORT</div>
            <div className="absolute right-[10%] top-1/2 -translate-y-1/2 text-plasma-accent/30 font-black text-3xl font-display">LONG</div>
          </div>

          {/* 스모 선수들 */}
          <div className="relative z-20 flex items-center justify-center">
            
            {/* RED */}
            <div 
              className="absolute"
              style={{ 
                width: '280px', 
                height: '280px',
                left: 'calc(50% - 360px)',
                transform: (isGameActive || isEnding) 
                  ? `translateX(${redWrestlerX}px)` 
                  : 'translateX(0)',
                transition: 'transform 0.1s ease-out',
                zIndex: redIsPushing ? 20 : 10
              }}
            >
              <SumoWrestler 
                color="#FF2A6D" 
                isPushing={redIsPushing && isGameActive}
                isPushed={greenIsPushing && isGameActive}
                isFalling={redIsFalling}
                isVictory={redIsVictory}
                intensity={impactIntensity}
              />
              {redIsFalling && <DustCloud side="right" />}
              
              <div className={`absolute -top-14 left-1/2 -translate-x-1/2 px-5 py-2 text-xl font-black border-2 whitespace-nowrap clip-path-button font-display ${
                myBet === 'RED' 
                  ? 'bg-plasma-danger border-plasma-danger text-white shadow-[0_0_25px_rgba(255,42,109,0.7)]' 
                  : 'bg-plasma-danger/20 border-plasma-danger text-plasma-danger'
              }`}>
                SHORT {myBet === 'RED' && '⭐'}
              </div>
            </div>

            {/* 충돌 이펙트 */}
            {isGameActive && impactIntensity > 0.15 && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <ImpactEffect intensity={impactIntensity} />
              </div>
            )}

            {/* GREEN */}
            <div 
              className="absolute"
              style={{ 
                width: '280px', 
                height: '280px',
                left: 'calc(50% + 80px)',
                transform: (isGameActive || isEnding) 
                  ? `translateX(${greenWrestlerX}px)` 
                  : 'translateX(0)',
                transition: 'transform 0.1s ease-out',
                zIndex: greenIsPushing ? 20 : 10
              }}
            >
              <SumoWrestler 
                color="#00FF9D" 
                isFlipped
                isPushing={greenIsPushing && isGameActive}
                isPushed={redIsPushing && isGameActive}
                isFalling={greenIsFalling}
                isVictory={greenIsVictory}
                intensity={impactIntensity}
              />
              {greenIsFalling && <DustCloud side="left" />}
              
              <div className={`absolute -top-14 left-1/2 -translate-x-1/2 px-5 py-2 text-xl font-black border-2 whitespace-nowrap clip-path-button font-display ${
                myBet === 'GREEN' 
                  ? 'bg-plasma-accent border-plasma-accent text-black shadow-[0_0_25px_rgba(0,255,157,0.7)]' 
                  : 'bg-plasma-accent/20 border-plasma-accent text-plasma-accent'
              }`}>
                LONG {myBet === 'GREEN' && '⭐'}
              </div>
            </div>
          </div>

          {/* COUNTDOWN */}
          {userGameState === 'COUNTDOWN' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-30">
              <div className="text-[280px] font-black font-display text-white animate-countdown text-glow-strong" key={countdown}>
                {countdown}
              </div>
            </div>
          )}

          {/* 파워 게이지 */}
          {(isGameActive || isEnding) && (
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 w-[1000px] z-20">
              <div className="flex items-center gap-6">
                <div className={`text-2xl font-black w-32 text-right font-display ${position < 0 ? 'text-plasma-danger text-glow' : 'text-plasma-danger/40'}`}>
                  SHORT
                </div>
                <div className="flex-1 h-12 bg-black/80 backdrop-blur-xl rounded-full overflow-hidden relative border-2 border-plasma-border">
                  <div className="absolute left-1/2 top-0 bottom-0 w-2 bg-white -translate-x-1/2 z-10" />
                  
                  <div className="absolute inset-0 flex">
                    <div className="w-1/2 flex justify-end">
                      <div 
                        className={`h-full bg-gradient-to-l from-plasma-danger to-plasma-danger/20 transition-all duration-150 ${
                          redIsPushing ? 'shadow-[0_0_25px_#FF2A6D]' : ''
                        }`}
                        style={{ width: `${Math.min(position < 0 ? Math.abs(position) : 0, 100)}%` }} 
                      />
                    </div>
                    <div className="w-1/2">
                      <div 
                        className={`h-full bg-gradient-to-r from-plasma-accent to-plasma-accent/20 transition-all duration-150 ${
                          greenIsPushing ? 'shadow-[0_0_25px_#00FF9D]' : ''
                        }`}
                        style={{ width: `${Math.min(position > 0 ? position : 0, 100)}%` }} 
                      />
                    </div>
                  </div>
                  
                  <div 
                    className="absolute top-1/2 -translate-y-1/2 w-5 h-14 bg-white rounded-full shadow-lg z-20 transition-all duration-150"
                    style={{ left: `${50 + (position / 2)}%`, transform: 'translateX(-50%) translateY(-50%)' }} 
                  />
                </div>
                <div className={`text-2xl font-black w-32 font-display ${position > 0 ? 'text-plasma-accent text-glow' : 'text-plasma-accent/40'}`}>
                  LONG
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

declare global {
  interface Window {
    ethereum?: any;
  }
}