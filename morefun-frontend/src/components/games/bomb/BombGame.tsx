import React, { useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import { Bomb, Skull, ShieldCheck, Coins, Users, Activity, RefreshCw, AlertCircle } from 'lucide-react';

const BACKEND_URL = 'http://localhost:3001/bomb';

interface Player {
  id: string;
  name: string;
  balance: number;
  roundProfit: number;
  isDead: boolean;
}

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

  .plasma-card {
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(0, 255, 157, 0.2);
  }
  
  .plasma-border { border-color: rgba(255, 255, 255, 0.1); }

  @keyframes scanline {
    0% { background-position: 0 0; }
    100% { background-position: 0 100%; }
  }

  @keyframes bomb-shake {
    0%, 100% { transform: rotate(0deg); }
    25% { transform: rotate(-8deg); }
    75% { transform: rotate(8deg); }
  }

  @keyframes bomb-pulse {
    0%, 100% { transform: scale(1); filter: drop-shadow(0 0 20px rgba(255, 42, 109, 0.5)); }
    50% { transform: scale(1.15); filter: drop-shadow(0 0 40px rgba(255, 42, 109, 0.9)); }
  }

  .animate-bomb-shake { animation: bomb-shake 0.3s infinite; }
  .animate-bomb-pulse { animation: bomb-pulse 1s ease-in-out infinite; }
`;

export default function BombGame() {
  const [players, setPlayers] = useState<Record<string, Player>>({});
  const [isExploded, setIsExploded] = useState(false);
  const [msg, setMsg] = useState("Waiting for players...");
  const [isConnected, setIsConnected] = useState(false);

  const socketRef = useRef<any>(null);
  const myId = socketRef.current?.id;

  useEffect(() => {
    const styleSheet = document.createElement("style");
    styleSheet.innerText = customStyles;
    document.head.appendChild(styleSheet);

    socketRef.current = io(BACKEND_URL);

    socketRef.current.on('connect', () => {
      console.log("✅ Bomb Game Connected!");
      setIsConnected(true);
      setMsg("Ready to Start");
    });

    socketRef.current.on('disconnect', () => {
      console.log("❌ Bomb Game Disconnected");
      setIsConnected(false);
      setMsg("Connection Lost...");
    });

    socketRef.current.on('error_msg', (error: string) => {
      alert(`⚠️ ${error}`);
    });

    socketRef.current.on('game_update', (data: any) => {
      setPlayers(data.players);
    });

    socketRef.current.on('game_exploded', (data: any) => {
      setIsExploded(true);
      setPlayers(data.players);
      setMsg("BOOM! 💥");

      setTimeout(() => {
        setIsExploded(false);
        setMsg("Ready for next round");
      }, 3000);
    });

    socketRef.current.on('game_start_announce', () => {
      setIsExploded(false);
      setMsg("PASS THE BOMB! 😡");
    });

    return () => {
      document.head.removeChild(styleSheet);
      socketRef.current.disconnect();
    };
  }, []);

  const handleStart = () => {
    if (!isConnected) return alert("서버와 연결되지 않았습니다. 백엔드를 확인하세요.");
    socketRef.current.emit('start_game');
  };

  const handlePass = () => {
    socketRef.current.emit('pass_bomb');
  };

  const playerList = Object.values(players);
  const currentHolder = playerList.length > 0 ? playerList.reduce((prev, current) => {
    if (prev.isDead) return current;
    if (current.isDead) return prev;
    return (prev.roundProfit > current.roundProfit) ? prev : current;
  }, playerList[0]) : null;

  const isGameRunning = playerList.some(p => p.roundProfit > 0);
  const amIHolder = currentHolder?.id === myId && isGameRunning;

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-black text-white font-sans overflow-hidden relative">
      {/* 배경 */}
      <div className="fixed inset-0 bg-black"></div>
      <div className="fixed inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-500/20 via-transparent to-transparent animate-pulse pointer-events-none"></div>
      <div className="fixed inset-0 grid-bg opacity-10"></div>
      <div className="scanline"></div>

      {/* 연결 상태 배지 - 좌하단 */}
      <div className={`fixed bottom-8 left-8 px-4 py-2 text-sm font-bold flex items-center gap-2 border-2 transition-all z-50 font-mono clip-path-button ${
        isConnected 
          ? 'bg-green-500/10 border-green-500 text-green-500 shadow-[0_0_20px_rgba(0,255,157,0.3)]' 
          : 'bg-red-500/10 border-red-500 text-red-500 shadow-[0_0_20px_rgba(255,42,109,0.3)]'
      }`}>
        <Activity size={16} className={isConnected ? "animate-pulse" : ""} />
        {isConnected ? "SERVER ONLINE" : "DISCONNECTED"}
      </div>

      {/* 메인 컨텐츠 - 왼쪽으로 이동 */}
      <div className="max-w-2xl w-full px-8 flex flex-col items-center justify-center ml-[-15%]">

        {/* 상태 메시지 */}
        <h1 className="text-6xl font-black mb-12 text-center font-display tracking-tighter">
          <span className={`${isExploded ? 'text-red-500 text-glow-strong animate-pulse' : isGameRunning ? 'text-red-500 text-glow' : 'text-white'}`}>
            {msg}
          </span>
        </h1>

        {/* 폭탄 아이콘 */}
        <div className={`mb-12 transition-all duration-300 ${isGameRunning ? 'scale-110' : 'scale-100'}`}>
          {isExploded ? (
            <div className="text-[200px] animate-ping drop-shadow-[0_0_80px_rgba(255,42,109,1)]">💥</div>
          ) : (
            <div className="relative">
              <Bomb 
                size={180} 
                className={`${
                  isGameRunning 
                    ? 'text-red-500 animate-bomb-pulse' 
                    : 'text-gray-600'
                } transition-all`}
              />
              {isGameRunning && (
                <span className="absolute -top-6 -right-6 text-green-500 font-black text-2xl animate-pulse bg-black/90 px-3 py-1 border-2 border-green-500 font-mono shadow-[0_0_20px_rgba(0,255,157,0.5)]">
                  +10%/s
                </span>
              )}
            </div>
          )}
        </div>

        {/* 버튼 영역 */}
        <div className="w-full mb-12">
          {isGameRunning ? (
            amIHolder ? (
              <button
                onClick={handlePass}
                className="w-full py-8 bg-red-500 hover:bg-red-600 text-white font-black text-4xl shadow-[0_0_40px_rgba(255,42,109,0.5)] hover:shadow-[0_0_60px_rgba(255,42,109,0.7)] active:scale-95 transition-all border-4 border-white animate-pulse font-display clip-path-button"
              >
                PASS BOMB! 🤬
              </button>
            ) : (
              <div className="w-full py-6 plasma-card text-gray-400 font-bold text-2xl flex items-center justify-center gap-3 border border-green-500/30 font-mono">
                <Bomb size={24} className="animate-bomb-shake text-red-500" />
                {currentHolder?.name} has the bomb...
              </div>
            )
          ) : (
            <button
              onClick={handleStart}
              disabled={!isConnected}
              className={`w-full px-12 py-6 font-black text-3xl transition-all flex items-center justify-center gap-3 font-display clip-path-button ${
                isConnected 
                  ? 'bg-green-500 hover:bg-green-400 text-black shadow-[0_0_40px_rgba(0,255,157,0.5)] hover:shadow-[0_0_60px_rgba(0,255,157,0.7)] active:scale-95' 
                  : 'bg-black/80 border-2 border-gray-600 text-gray-600 cursor-not-allowed'
              }`}
            >
              {isConnected ? (
                <>
                  <RefreshCw size={28} />
                  START ROUND (10 BOTS 🤖)
                </>
              ) : (
                <>
                  <AlertCircle size={28} />
                  CONNECTING TO SERVER...
                </>
              )}
            </button>
          )}
        </div>

        {/* 플레이어 리스트 */}
        <div className="w-full plasma-card overflow-hidden border-2 border-gray-800 shadow-[0_0_40px_rgba(0,0,0,0.5)]">
          {/* 헤더 */}
          <div className="px-6 py-4 bg-black/70 border-b-2 border-gray-800">
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-3 font-display font-black text-xl text-white">
                <Users size={20} /> 
                PLAYERS ({playerList.length})
              </span>
              <span className="text-xs font-bold bg-green-500/20 border border-green-500 text-green-500 px-3 py-1 font-mono">
                LAST MAN STANDING
              </span>
            </div>
          </div>

          {/* 플레이어 목록 */}
          <div className="divide-y divide-gray-800 max-h-[400px] overflow-y-auto">
            {playerList.map(p => {
              const isMe = p.id === myId;
              const isThisHolder = p.id === currentHolder?.id && isGameRunning;

              return (
                <div 
                  key={p.id} 
                  className={`flex justify-between items-center px-6 py-4 transition-all ${
                    isThisHolder 
                      ? 'bg-red-500/20 border-l-4 border-red-500 shadow-[inset_0_0_20px_rgba(255,42,109,0.2)]' 
                      : 'bg-black/30'
                  } ${
                    p.isDead 
                      ? 'opacity-30 grayscale' 
                      : ''
                  }`}
                >
                  {/* 왼쪽: 플레이어 정보 */}
                  <div className="flex items-center gap-4">
                    {p.isDead ? (
                      <Skull size={28} className="text-gray-600" />
                    ) : isThisHolder ? (
                      <Bomb size={28} className="text-red-500 animate-bomb-shake" />
                    ) : (
                      <ShieldCheck size={28} className="text-green-500" />
                    )}
                    
                    <div className="text-left">
                      <div className="text-white font-bold text-lg flex items-center gap-2 font-mono">
                        {p.name} 
                        {isMe && (
                          <span className="text-xs bg-green-500 text-black px-2 py-0.5 font-black">
                            YOU
                          </span>
                        )}
                      </div>
                      <div className="text-gray-400 text-sm flex items-center gap-1 font-mono">
                        <Coins size={12} /> 
                        ${p.balance.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* 오른쪽: PnL */}
                  <div className="text-right">
                    <div className="text-xs text-gray-400 font-mono tracking-wider">
                      UNREALIZED PNL
                    </div>
                    <div className={`font-mono font-black text-2xl ${
                      p.roundProfit > 0 
                        ? 'text-green-500 text-glow' 
                        : 'text-gray-600'
                    }`}>
                      +${p.roundProfit.toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* 플레이어 없을 때 */}
            {playerList.length === 0 && (
              <div className="p-8 text-center">
                <AlertCircle size={48} className="text-gray-600 mx-auto mb-4" />
                <div className="text-gray-400 text-lg font-mono">
                  Waiting for server connection...
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}