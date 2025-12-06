import React, { useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import { TrendingUp, TrendingDown, XCircle, Wallet, Zap, Trophy, Timer, Activity, AlertTriangle } from 'lucide-react';
import { useGameScale } from '../../../hooks/useGameScale';
import TradingViewChart from '../../shared/TradingViewChart'; // 차트 컴포넌트

const BACKEND_URL = 'http://localhost:3001/rektrace';

interface Player {
  id: string;
  balance: number;
  positionSize: number;
  leverage: number;
  totalEquity: number;
  roi: number;
  positionType: 'LONG' | 'SHORT' | 'NONE';
  entryPrice: number;
  lastPnL: number;
}

export default function RektGame() {
  const [price, setPrice] = useState(0);
  const [leaderboard, setLeaderboard] = useState<Player[]>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isRacing, setIsRacing] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  // UI States
  const [betPercent, setBetPercent] = useState(50);
  const [leverage, setLeverage] = useState(50);
  const [showResultPopup, setShowResultPopup] = useState(false);
  const [lastTradeResult, setLastTradeResult] = useState(0);

  const socketRef = useRef<any>(null);
  // ★ [수정] 이 줄이 빠져 있었습니다. 소켓 ID를 가져오는 변수입니다.
  const myId = socketRef.current?.id;

  useEffect(() => {
    socketRef.current = io(BACKEND_URL);

    socketRef.current.on('game_update', (data: any) => {
      setPrice(data.price);
      setLeaderboard(data.leaderboard);
    });

    socketRef.current.on('trade_closed', () => {
      setShowResultPopup(true);
      setTimeout(() => setShowResultPopup(false), 3000);
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRacing && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsRacing(false);
      setIsGameOver(true);
    }
    return () => clearInterval(interval);
  }, [isRacing, timeLeft]);

  const myData = leaderboard.find(p => p.id === socketRef.current?.id);
  const myEquity = myData?.totalEquity || 1000;
  const myBalance = myData?.balance || 1000;
  const myRoi = myData?.roi || 0;

  useEffect(() => {
    if (myData) setLastTradeResult(myData.lastPnL);
  }, [myData?.lastPnL]);

  const handleTrade = (type: 'LONG' | 'SHORT' | 'CLOSE') => {
    if (isGameOver && type !== 'CLOSE') return;
    if (!isRacing && !isGameOver && type !== 'CLOSE') setIsRacing(true);

    if (type === 'CLOSE') {
      socketRef.current.emit('trade_action', { type });
    } else {
      const betAmount = Math.floor(myBalance * (betPercent / 100));
      if (betAmount <= 0) return alert("잔고가 부족합니다!");

      socketRef.current.emit('trade_action', {
        type,
        amount: betAmount,
        leverage: leverage
      });
    }
  };

  const resetGame = () => window.location.reload();
  const calculatedBetAmount = Math.floor(myBalance * (betPercent / 100));

  const scale = useGameScale(1920, 1080);

  return (
    <div className="w-full h-full bg-black text-white font-sans overflow-hidden flex items-center justify-center relative">
      <div className="scanline"></div>

      {/* 스케일 적용된 컨테이너 */}
      <div style={{ transform: `scale(${scale})`, width: '1920px', height: '1080px' }} className="flex origin-center">

        {/* [LEFT] 게임 컨트롤 패널 (35%) */}
        <div className="w-[35%] h-full p-6 flex flex-col gap-6 border-r border-plasma-border bg-black/80 backdrop-blur-md relative z-20">

          {/* Header */}
          <div>
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-plasma-danger to-plasma-accent tracking-tighter font-display">
              REKT RACE
            </h1>
            <p className="text-xs text-plasma-muted font-mono mt-1">LOSING IS WINNING. SURVIVE THE DUMP.</p>
          </div>

          {/* Status Bar */}
          <div className="bg-plasma-card p-4 border border-plasma-border flex justify-between items-center shadow-[0_0_15px_rgba(0,255,157,0.1)]">
            <div className="flex flex-col">
              <span className="text-xs text-plasma-muted font-bold mb-1 flex items-center gap-1 font-mono"><Timer size={12} /> TIMER</span>
              <span className={`text-3xl font-mono font-bold ${timeLeft < 10 ? 'text-plasma-danger animate-pulse' : 'text-white'}`}>
                {timeLeft}s
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className="text-xs text-plasma-muted font-bold mb-1 flex items-center justify-end gap-1 font-mono"><Wallet size={12} /> EQUITY</span>
              <span className={`text-3xl font-mono font-bold ${myRoi < 0 ? 'text-plasma-accent text-glow' : 'text-white'}`}>
                ${myEquity.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>

          {/* Main Controls */}
          <div className="flex-1 flex flex-col justify-center gap-4">
            {isGameOver ? (
              <div className="bg-plasma-danger/10 p-8 border border-plasma-danger text-center animate-pulse plasma-card">
                <h2 className="text-4xl font-black text-plasma-danger mb-2 font-display">GAME OVER</h2>
                <div className="text-xl mb-6 font-mono">Final ROI: <span className={myRoi < 0 ? "text-plasma-accent" : "text-white"}>{myRoi.toFixed(2)}%</span></div>
                <button onClick={resetGame} className="px-8 py-3 bg-plasma-danger text-white font-bold hover:scale-105 transition font-display clip-path-button">Try Again</button>
              </div>
            ) : !myData || myData.positionType === 'NONE' ? (
              // [포지션 없을 때: 베팅 UI]
              <div className="space-y-6">
                <div className="bg-black p-5 border border-plasma-border shadow-inner plasma-card">
                  {/* Amount Slider */}
                  <div className="mb-6">
                    <div className="flex justify-between text-sm text-plasma-muted mb-2 font-bold font-mono">
                      <span>AMOUNT</span>
                      <span className="text-plasma-accent">{betPercent}%</span>
                    </div>
                    <input
                      type="range" min="1" max="100" value={betPercent}
                      onChange={(e) => setBetPercent(Number(e.target.value))}
                      className="w-full h-2 bg-gray-800 appearance-none cursor-pointer accent-plasma-accent"
                    />
                  </div>
                  {/* Leverage Slider */}
                  <div>
                    <div className="flex justify-between text-sm text-plasma-muted mb-2 font-bold font-mono">
                      <span>LEVERAGE</span>
                      <span className="text-yellow-400">{leverage}x</span>
                    </div>
                    <input
                      type="range" min="1" max="100" value={leverage}
                      onChange={(e) => setLeverage(Number(e.target.value))}
                      className="w-full h-2 bg-gray-800 appearance-none cursor-pointer accent-yellow-400"
                    />
                  </div>
                  <div className="mt-4 pt-4 border-t border-plasma-border text-center">
                    <span className="text-plasma-muted text-xs font-bold mr-2 font-mono">EST. POSITION</span>
                    <span className="text-xl font-bold text-white font-mono">${(calculatedBetAmount * leverage).toLocaleString()}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => handleTrade('LONG')} className="py-6 bg-plasma-accent/10 border border-plasma-accent hover:bg-plasma-accent hover:text-black transition-all group font-display clip-path-button">
                    <TrendingUp className="mx-auto mb-2 text-plasma-accent group-hover:text-black" />
                    <span className="text-2xl font-black text-plasma-accent group-hover:text-black">LONG</span>
                  </button>
                  <button onClick={() => handleTrade('SHORT')} className="py-6 bg-plasma-danger/10 border border-plasma-danger hover:bg-plasma-danger hover:text-white transition-all group font-display clip-path-button">
                    <TrendingDown className="mx-auto mb-2 text-plasma-danger group-hover:text-white" />
                    <span className="text-2xl font-black text-plasma-danger group-hover:text-white">SHORT</span>
                  </button>
                </div>
              </div>
            ) : (
              // [포지션 있을 때: 청산 UI]
              <div className="space-y-4 animate-in fade-in zoom-in duration-300">
                <button
                  onClick={() => handleTrade('CLOSE')}
                  className="w-full py-8 bg-black hover:bg-gray-900 border-2 border-white/20 flex flex-col items-center justify-center gap-2 group transition-all font-display clip-path-button"
                >
                  <XCircle size={48} className="text-gray-400 group-hover:text-white transition" />
                  <span className="text-3xl font-black text-white">CLOSE POSITION</span>
                </button>

                <div className="bg-black p-6 border border-plasma-border relative overflow-hidden plasma-card">
                  <div className={`absolute top-0 left-0 w-1.5 h-full ${myData.positionType === 'LONG' ? 'bg-plasma-accent' : 'bg-plasma-danger'}`}></div>
                  <div className="grid grid-cols-2 gap-y-4 pl-4">
                    <div>
                      <div className="text-xs text-plasma-muted font-bold font-mono">ENTRY PRICE</div>
                      <div className="text-lg font-mono text-white">${myData.entryPrice.toLocaleString()}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-plasma-muted font-bold font-mono">SIZE</div>
                      <div className="text-lg font-mono text-white">${(myData.positionSize * myData.leverage).toLocaleString()}</div>
                    </div>
                    <div className="col-span-2 pt-4 border-t border-plasma-border flex justify-between items-end">
                      <div className={`text-2xl font-black font-display ${myData.positionType === 'LONG' ? 'text-plasma-accent' : 'text-plasma-danger'}`}>
                        {myData.positionType} <span className="text-sm bg-gray-800 px-2 py-1 text-white ml-2 font-mono">x{myData.leverage}</span>
                      </div>
                      <div className={`text-2xl font-mono font-bold ${(myData.totalEquity - myData.balance - myData.positionSize) >= 0 ? 'text-plasma-accent text-glow' : 'text-plasma-danger'}`}>
                        {(myData.totalEquity - myData.balance - myData.positionSize).toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Leaderboard (Mini) */}
          <div className="h-48 bg-black/50 border border-plasma-border overflow-hidden flex flex-col plasma-card">
            <div className="p-3 bg-black/40 text-xs font-bold text-plasma-muted border-b border-plasma-border flex justify-between font-mono">
              <span>LIVE RANKING</span>
              <span>LOWEST ROI = WIN</span>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-hide">
              {leaderboard.map((p, idx) => (
                <div key={p.id} className={`flex justify-between items-center p-2 text-sm ${p.id === myId ? 'bg-plasma-accent/10 border border-plasma-accent/30' : 'hover:bg-white/5'}`}>
                  <div className="flex gap-3">
                    <span className="w-5 text-center text-plasma-muted font-bold font-mono">{idx + 1}</span>
                    <span className="font-mono text-gray-300">{p.id.slice(0, 6)}...</span>
                  </div>
                  <span className={`font-bold font-mono ${p.roi < 0 ? 'text-plasma-accent' : 'text-plasma-danger'}`}>{p.roi.toFixed(2)}%</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* [RIGHT] 차트 영역 (65%) */}
        <div className="flex-1 h-full bg-black flex flex-col">

          {/* 상단 가격 정보바 (차트 위) */}
          <div className="w-full bg-black border-b border-plasma-border p-4 flex items-center justify-between z-30">
            <div className="flex items-center gap-4">
              <div className="text-xs text-plasma-muted font-bold font-mono tracking-widest">BTC/USDT LIVE</div>
              <div className="text-3xl font-mono font-black text-white flex items-center gap-2">
                ${price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-plasma-accent opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-plasma-accent"></span>
                </span>
              </div>
            </div>
            {/* 추가 정보나 상태를 여기에 넣을 수 있음 */}
          </div>

          {/* 차트 컨테이너 */}
          <div className="flex-1 relative">
            <TradingViewChart />

            {/* 결과 팝업 (중앙) */}
            {showResultPopup && (
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 animate-bounce">
                <div className={`px-12 py-8 border-4 shadow-2xl bg-black/90 backdrop-blur-xl plasma-card ${lastTradeResult >= 0 ? 'border-plasma-accent shadow-[0_0_30px_rgba(0,255,157,0.3)]' : 'border-plasma-danger shadow-[0_0_30px_rgba(255,42,109,0.3)]'}`}>
                  <div className="text-white text-2xl font-black mb-2 text-center uppercase font-display">Trade Result</div>
                  <div className={`text-6xl font-mono font-black ${lastTradeResult >= 0 ? 'text-plasma-accent text-glow' : 'text-plasma-danger text-glow-danger'}`}>
                    {lastTradeResult >= 0 ? '+' : ''}{lastTradeResult.toFixed(2)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}