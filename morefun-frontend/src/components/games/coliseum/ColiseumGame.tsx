import React, { useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import { Swords, Users, Skull, Trophy, Activity, TrendingUp, TrendingDown, Timer, Bot } from 'lucide-react';
import { useGameScale } from '../../../hooks/useGameScale';

const BACKEND_URL = 'http://localhost:3001/coliseum';

interface ColiPlayer {
  id: string;
  name: string;
  side: 'LONG' | 'SHORT' | 'NONE';
  pnl: number;
  isReady: boolean;
  isBot?: boolean;
}

interface GameRoom {
  roomId: string;
  playerA: ColiPlayer;
  playerB: ColiPlayer;
  endTime: number;
  isActive: boolean;
  winnerId: string | null;
}

export default function ColiseumGame() {
  const [status, setStatus] = useState<'IDLE' | 'WAITING' | 'MATCHED' | 'PLAYING' | 'FINISHED'>('IDLE');
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [price, setPrice] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [isConnected, setIsConnected] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const socketRef = useRef<any>(null);

  const addLog = (msg: string) => {
    setLogs(prev => [`${new Date().toLocaleTimeString()} - ${msg}`, ...prev].slice(0, 5));
  };

  useEffect(() => {
    socketRef.current = io(BACKEND_URL);

    socketRef.current.on('connect', () => {
      addLog(`Connected: ${socketRef.current.id}`);
      setIsConnected(true);
    });

    socketRef.current.on('disconnect', () => {
      addLog("Disconnected");
      setIsConnected(false);
      setStatus('IDLE');
    });

    socketRef.current.on('queue_status', (msg: string) => {
      if (msg === 'waiting') setStatus('WAITING');
    });

    socketRef.current.on('match_found', (initialRoom: GameRoom) => {
      addLog(`Match! Room: ${initialRoom.roomId}`);
      setRoom(initialRoom);
      setStatus('MATCHED');
    });

    socketRef.current.on('game_update', (data: { room: GameRoom, price: number }) => {
      setRoom(data.room);
      setPrice(data.price);
      if (data.room.isActive) {
        setStatus('PLAYING');
        const left = Math.max(0, Math.ceil((data.room.endTime - Date.now()) / 1000));
        setTimeLeft(left);
      }
      if (data.room.winnerId) {
        setStatus('FINISHED');
      }
    });

    socketRef.current.on('opponent_left', () => {
      alert("Opponent Left!");
      window.location.reload();
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (status === 'PLAYING') {
      interval = setInterval(() => {
        setTimeLeft(prev => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [status]);

  const joinQueue = () => {
    if (!isConnected) return alert("Disconnected");
    setStatus('WAITING');
    socketRef.current.emit('join_queue', (res: string) => addLog(`Queue: ${res}`));
  };

  const playVsBot = () => {
    if (!isConnected) return alert("Disconnected");
    addLog("Requesting Bot Match...");
    socketRef.current.emit('join_bot_game', (res: string) => addLog(`Bot Match: ${res}`));
  };

  const selectSide = (side: 'LONG' | 'SHORT') => {
    socketRef.current.emit('select_side', side);
  };

  const resetGame = () => window.location.reload();

  const myId = socketRef.current?.id;
  const me = room ? (room.playerA.id === myId ? room.playerA : room.playerB) : null;
  const opponent = room ? (room.playerA.id === myId ? room.playerB : room.playerA) : null;

  const scale = useGameScale(1920, 1080);

  return (
    <div className="w-full h-full flex items-center justify-center bg-black text-white font-sans overflow-hidden relative">
      <div className="scanline"></div>
      <div style={{ transform: `scale(${scale})`, width: '1920px', height: '1080px' }} className="flex flex-col items-center justify-center origin-center">
        <div className="max-w-4xl mx-auto p-4 h-full flex flex-col items-center justify-center font-sans text-white relative">

          {/* 디버그 로그창 */}
          <div className="fixed top-20 left-4 bg-black/80 p-3 text-xs font-mono text-plasma-accent border border-plasma-accent w-64 z-50 pointer-events-none opacity-80">
            <div className="border-b border-plasma-accent mb-1 font-bold">DEBUG LOG</div>
            {logs.map((log, i) => <div key={i} className="truncate">{log}</div>)}
          </div>

          <div className={`fixed top-4 right-4 px-3 py-1 text-xs font-bold flex items-center gap-2 border ${isConnected ? 'bg-plasma-accent/20 border-plasma-accent text-plasma-accent' : 'bg-plasma-danger/20 border-plasma-danger text-plasma-danger'}`}>
            <Activity size={12} className={isConnected ? "animate-pulse" : ""} />
            {isConnected ? "Server Online" : "Disconnected"}
          </div>

          <h1 className="text-4xl font-black mb-8 text-transparent bg-clip-text bg-gradient-to-r from-plasma-accent to-white uppercase flex items-center gap-3 drop-shadow-lg font-display tracking-widest">
            <Swords size={40} className="text-plasma-accent" /> Coliseum 1000x
          </h1>

          {status === 'IDLE' && (
            <div className="flex flex-col gap-4 w-full max-w-md">
              <button
                onClick={joinQueue}
                disabled={!isConnected}
                className={`w-full py-5 text-2xl font-black transition transform active:scale-95 font-display clip-path-button ${isConnected ? 'bg-plasma-accent text-black hover:bg-green-400' : 'bg-plasma-card border border-plasma-muted text-plasma-muted cursor-not-allowed'}`}
              >
                {isConnected ? "ENTER ARENA (PvP)" : "Connecting..."}
              </button>

              <button
                onClick={playVsBot}
                disabled={!isConnected}
                className="w-full py-4 text-xl font-bold border border-plasma-accent text-plasma-accent hover:bg-plasma-accent/10 transition flex items-center justify-center gap-2 font-display clip-path-button"
              >
                <Bot size={24} /> PRACTICE (vs BOT)
              </button>
            </div>
          )}

          {status === 'WAITING' && (
            <div className="text-center p-8 bg-plasma-card border border-plasma-accent w-full max-w-md animate-pulse">
              <div className="loader border-t-4 border-plasma-accent rounded-full w-16 h-16 animate-spin mx-auto mb-6"></div>
              <p className="text-2xl font-bold text-white mb-2 font-display">Searching for Opponent...</p>
            </div>
          )}

          {(status === 'MATCHED' || status === 'PLAYING' || status === 'FINISHED') && room && me && opponent && (
            <div className="w-full animate-in fade-in zoom-in duration-300">
              <div className="flex justify-between items-center bg-plasma-card p-4 mb-6 border border-plasma-accent shadow-[0_0_15px_rgba(0,255,157,0.1)]">
                <div className="text-3xl font-mono font-bold flex items-center gap-2 text-plasma-accent">
                  <Timer /> {status === 'FINISHED' ? '0' : timeLeft}s
                </div>
                <div className="text-xl font-bold text-white font-mono">
                  BTC: <span className="text-plasma-accent">${price.toLocaleString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 md:gap-8 relative">
                <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-black text-white font-black text-2xl w-14 h-14 flex items-center justify-center border-2 border-plasma-accent z-10 font-display">VS</div>

                {/* 나 */}
                <div className={`p-6 border-2 ${me.pnl >= opponent.pnl ? 'border-plasma-accent bg-plasma-accent/5' : 'border-plasma-danger bg-plasma-danger/5'} flex flex-col items-center transition-all plasma-card`}>
                  <div className="text-plasma-accent font-bold mb-2 bg-plasma-accent/10 px-3 py-1 text-sm font-mono">YOU</div>
                  <div className={`text-5xl font-black mb-6 font-mono ${me.pnl >= 0 ? 'text-plasma-accent text-glow' : 'text-plasma-danger text-glow-danger'}`}>
                    {me.pnl > 0 ? '+' : ''}{me.pnl.toFixed(1)}%
                  </div>
                  {status === 'MATCHED' && !me.isReady ? (
                    <div className="flex flex-col w-full gap-3 animate-pulse">
                      <button onClick={() => selectSide('LONG')} className="w-full py-4 bg-plasma-accent text-black font-black text-xl hover:brightness-110 flex items-center justify-center gap-2 font-display clip-path-button"><TrendingUp size={20} /> LONG</button>
                      <button onClick={() => selectSide('SHORT')} className="w-full py-4 bg-plasma-danger text-white font-black text-xl hover:brightness-110 flex items-center justify-center gap-2 font-display clip-path-button"><TrendingDown size={20} /> SHORT</button>
                    </div>
                  ) : (
                    <div className="text-2xl font-black px-6 py-3 bg-black/50 border border-plasma-muted font-display tracking-widest">
                      {me.side}
                    </div>
                  )}
                </div>

                {/* 상대방 */}
                <div className={`p-6 border-2 ${opponent.pnl > me.pnl ? 'border-plasma-accent bg-plasma-accent/5' : 'border-plasma-muted bg-black/20'} flex flex-col items-center plasma-card`}>
                  <div className="text-plasma-muted font-bold mb-2 bg-white/5 px-3 py-1 text-sm flex items-center gap-2 font-mono">
                    {opponent.isBot && <Bot size={14} className="text-plasma-accent" />} {opponent.name}
                  </div>
                  <div className="text-5xl font-black mb-6 text-plasma-muted blur-sm select-none font-mono">
                    {status === 'MATCHED' ? '???' : `${opponent.pnl > 0 ? '+' : ''}${opponent.pnl.toFixed(1)}%`}
                  </div>
                  <div className="text-xl font-bold bg-black/50 px-6 py-3 border border-plasma-muted opacity-70 font-display tracking-widest">
                    {status === 'MATCHED' ? (opponent.isReady ? 'READY' : 'CHOOSING...') : opponent.side}
                  </div>
                </div>
              </div>

              {status === 'FINISHED' && (
                <div className="mt-8 text-center animate-bounce">
                  <div className="text-6xl font-black text-plasma-accent drop-shadow-lg font-display">
                    {room.winnerId === myId ? "🏆 VICTORY!" : room.winnerId === 'DRAW' ? "🤝 DRAW" : "💀 DEFEATED"}
                  </div>
                  <button onClick={resetGame} className="mt-8 px-10 py-4 bg-plasma-accent text-black font-black text-xl hover:scale-105 transition font-display clip-path-button">
                    Play Again
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}