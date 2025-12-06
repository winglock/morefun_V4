import React, { useEffect, useState, useRef } from 'react';
import { Gem, Skull, ArrowUp, Lock, Coins, PlayCircle, GraduationCap, RefreshCw, Wallet, TrendingUp, Shuffle } from 'lucide-react';
import { useGameScale } from '../../../hooks/useGameScale';
import Link from 'next/link';

// Mock Socket.IO for demo purposes
const createMockSocket = () => {
  const listeners: Record<string, Function[]> = {};

  return {
    emit: (event: string, data?: any) => {
      console.log('Emit:', event, data);

      if (event === 'start_game') {
        const session = {
          id: 'mock-' + Date.now(),
          betAmount: data.betAmount,
          currentLevel: 0,
          currentMultiplier: 1.0,
          profit: 0,
          status: 'PLAYING',
          revealed: Array(25).fill(0).map((_, i) => Array(data.rowStructure ? data.rowStructure[i] : ROW_STRUCTURE[i]).fill(0)),
          isDemo: data.isDemo
        };
        setTimeout(() => {
          listeners['game_update']?.forEach(fn => fn(session));
        }, 100);
      } else if (event === 'select_tile') {
        setTimeout(() => {
          const currentLevel = (window as any).__mockLevel || 0;
          const isDemo = (window as any).__mockIsDemo;

          // 🎲 House Edge: Demo는 공정, Real은 조작
          let deathChance = 0.20; // 기본 20%
          if (!isDemo) {
            // 실전 모드: 층수가 올라갈수록 사망 확률 급증
            deathChance = 0.25 + (currentLevel * 0.035); // 25% ~ 110%
            // 고층(15층+)에서는 거의 무조건 죽음
            if (currentLevel >= 15) deathChance = 0.85 + Math.random() * 0.15;
          }

          const isBomb = Math.random() < deathChance;
          const revealed = (window as any).__mockRevealed || [];
          revealed[currentLevel][data] = isBomb ? 2 : 1;

          const mockSession = {
            currentLevel: currentLevel,
            status: isBomb ? 'BUSTED' : 'PLAYING',
            profit: isBomb ? 0 : ((window as any).__mockBet || 10) * MULTIPLIERS[currentLevel],
            currentMultiplier: MULTIPLIERS[currentLevel],
            revealed: revealed
          };

          if (!isBomb) {
            (window as any).__mockLevel = currentLevel + 1;
            mockSession.currentLevel = currentLevel + 1;
          }

          listeners['game_update']?.forEach(fn => fn(mockSession));

          if (isBomb || (window as any).__mockLevel >= 25) {
            listeners['game_over']?.forEach(fn => fn({
              result: mockSession.status,
              profit: mockSession.profit,
              isDemo: (window as any).__mockIsDemo
            }));
          }
        }, 400);
      } else if (event === 'cash_out') {
        setTimeout(() => {
          const level = ((window as any).__mockLevel || 1) - 1;
          listeners['game_over']?.forEach(fn => fn({
            result: 'CASHED_OUT',
            profit: ((window as any).__mockBet || 10) * MULTIPLIERS[level],
            isDemo: (window as any).__mockIsDemo
          }));
        }, 100);
      }
    },
    on: (event: string, callback: Function) => {
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(callback);
    },
    disconnect: () => { }
  };
};

const ROWS = 25;
// 역피라미드 → 피라미드 구조 (넓음 → 좁음 → 넓음)
// 시작은 쉽게, 중간은 어렵게, 끝은 불가능하게
const ROW_STRUCTURE = [
  7, 7, 6, 6,      // 1~4층: 넓음 (쉬움)
  5, 5, 4, 4,      // 5~8층: 좁아짐
  3, 3, 3,         // 9~11층: 가장 좁음 (어려움)
  2, 2, 2,         // 12~14층: 극도로 좁음
  3, 3, 3,         // 15~17층: 조금 넓어짐 (희망 고문)
  4, 4, 5,         // 18~20층: 더 넓어짐
  5, 6, 6,         // 21~23층: 넓어지지만...
  7, 7             // 24~25층: 가장 넓지만 도달 불가능
];

const MULTIPLIERS = [
  1.15, 1.35, 1.60, 1.90,     // 1~4층
  2.30, 2.80, 3.50, 4.40,     // 5~8층
  5.80, 7.80, 10.50,          // 9~11층
  15.00, 22.00, 33.00,        // 12~14층 (함정)
  50.00, 75.00, 115.00,       // 15~17층
  180.00, 280.00, 450.00,     // 18~20층
  720.00, 1150.00, 1850.00,   // 21~23층
  3000.00, 5000.00            // 24~25층 (절대 도달 불가)
];

const CHAIN_CONFIG = {
  chainId: '0xaa02',
  chainName: 'Insectarium Testnet',
  nativeCurrency: { name: 'M', symbol: 'M', decimals: 18 },
  rpcUrls: ['https://rpc.insectarium.memecore.net'],
  blockExplorerUrls: ['https://explorer.insectarium.memecore.net']
};

export default function DeathFunBoard() {
  const [gameState, setGameState] = useState<any>(null);
  const [betAmount, setBetAmount] = useState(10);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [balance, setBalance] = useState('0');
  const [rowStructure, setRowStructure] = useState<number[]>(ROW_STRUCTURE);

  const socketRef = useRef<any>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // 🎯 자동 스크롤 - 레벨 변경시 즉시 실행
  useEffect(() => {
    if (!scrollContainerRef.current || !gameState) return;

    const container = scrollContainerRef.current;
    const currentLevel = gameState.currentLevel;

    if (gameState.status === 'PLAYING') {
      const activeRow = document.getElementById(`game-row-${currentLevel}`);

      if (activeRow) {
        // 요소의 위치와 높이 가져오기
        const rowTop = activeRow.offsetTop;
        const rowHeight = activeRow.offsetHeight;

        // 컨테이너 중앙으로 스크롤
        const scrollTo = rowTop - (container.clientHeight / 2) + (rowHeight / 2);

        container.scrollTo({
          top: Math.max(0, scrollTo),
          behavior: 'smooth'
        });
      }
    }
  }, [gameState?.currentLevel, gameState?.status]);

  // Initial scroll to bottom (Level 0)
  useEffect(() => {
    if (scrollContainerRef.current) {
      setTimeout(() => {
        const level0 = document.getElementById('game-row-0');
        if (level0 && scrollContainerRef.current) {
          level0.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }, 500);
    }
  }, []);

  const connectWallet = async () => {
    const { ethereum } = window as any;
    if (!ethereum) {
      alert('Please install MetaMask to play with real M tokens!');
      return;
    }

    try {
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });

      try {
        await ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: CHAIN_CONFIG.chainId }],
        });
      } catch (switchError: any) {
        if (switchError.code === 4902) {
          await ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [CHAIN_CONFIG],
          });
        }
      }

      setWalletAddress(accounts[0]);
      setWalletConnected(true);

      const balanceWei = await ethereum.request({
        method: 'eth_getBalance',
        params: [accounts[0], 'latest'],
      });
      const balanceM = parseInt(balanceWei, 16) / 1e18;
      setBalance(balanceM.toFixed(4));

    } catch (error) {
      console.error('Wallet connection failed:', error);
      alert('Failed to connect wallet');
    }
  };

  const submitToChain = async (result: string, profit: number) => {
    const { ethereum } = window as any;
    if (!ethereum || !walletConnected) return;

    try {
      const message = `VERTEX | ${result} | ${profit.toFixed(4)}M | ${new Date().toISOString()}`;
      const hexData = '0x' + Array.from(message).map((c: any) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');

      const txHash = await ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: walletAddress,
          to: walletAddress,
          value: '0x0',
          data: hexData,
        }],
      });

      console.log('Result recorded:', txHash);
    } catch (error) {
      console.error('Chain submission failed:', error);
    }
  };

  const processBet = async (amount: number): Promise<boolean> => {
    const { ethereum } = window as any;
    if (!ethereum || !walletConnected) return false;

    try {
      const valueWei = '0x' + Math.floor(amount * 1e18).toString(16);

      await ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: walletAddress,
          to: walletAddress,
          value: valueWei,
        }],
      });

      return true;
    } catch (error) {
      console.error('Bet transaction failed:', error);
      return false;
    }
  };

  useEffect(() => {
    socketRef.current = createMockSocket();

    socketRef.current.on('game_update', (data: any) => {
      setGameState(data);
      setIsAnimating(false);
    });

    socketRef.current.on('game_over', (data: any) => {
      if (!data.isDemo && walletConnected) {
        submitToChain(data.result, data.profit);
      }
    });

    const checkWallet = async () => {
      const { ethereum } = window as any;
      if (ethereum?.selectedAddress) {
        setWalletAddress(ethereum.selectedAddress);
        setWalletConnected(true);
        try {
          const balanceWei = await ethereum.request({
            method: 'eth_getBalance',
            params: [ethereum.selectedAddress, 'latest'],
          });
          setBalance((parseInt(balanceWei, 16) / 1e18).toFixed(4));
        } catch (e) { }
      }
    };
    checkWallet();

    return () => socketRef.current?.disconnect();
  }, [walletConnected]);

  const handleStart = async (demoMode: boolean) => {
    if (!demoMode && !walletConnected) {
      alert('Connect wallet for Real Play!');
      return;
    }

    if (!demoMode) {
      const success = await processBet(betAmount);
      if (!success) {
        alert('Transaction failed');
        return;
      }
    }

    setIsDemo(demoMode);
    setGameState(null);

    (window as any).__mockLevel = 0;
    (window as any).__mockBet = betAmount;
    (window as any).__mockIsDemo = demoMode;
    (window as any).__mockRevealed = Array(25).fill(0).map((_, i) => Array(rowStructure[i]).fill(0));

    socketRef.current.emit('start_game', { betAmount, isDemo: demoMode, rowStructure });
  };

  const handleTileClick = (colIdx: number) => {
    if (!gameState || gameState.status !== 'PLAYING' || isAnimating) return;
    setIsAnimating(true);
    socketRef.current.emit('select_tile', colIdx);
  };

  const handleCashOut = () => {
    if (!gameState || gameState.status !== 'PLAYING' || gameState.currentLevel === 0) return;
    socketRef.current.emit('cash_out');
  };

  const shuffleRows = () => {
    if (gameState) return; // Don't shuffle while playing
    const newStructure = Array(25).fill(0).map(() => Math.floor(Math.random() * 6) + 2); // Random 2-7
    setRowStructure(newStructure);
    
    // Re-center after shuffle
    setTimeout(() => {
        const level0 = document.getElementById('game-row-0');
        if (level0 && scrollContainerRef.current) {
          level0.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
    }, 100);
  };

  const renderRow = (rowIdx: number) => {
    const isActiveRow = gameState?.status === 'PLAYING' && gameState?.currentLevel === rowIdx;
    const isPassedRow = gameState?.currentLevel > rowIdx;
    const multiplier = MULTIPLIERS[rowIdx];
    const tileCount = rowStructure[rowIdx];
    const tiles = Array.from({ length: tileCount }, (_, i) => i);

    // 층수별 난이도 색상
    let difficultyColor = 'text-plasma-accent';
    let difficultyBorder = 'border-plasma-accent/30';
    let difficultyShadow = 'shadow-[0_0_20px_rgba(0,255,157,0.15)]';

    if (rowIdx >= 8 && rowIdx < 14) {
      difficultyColor = 'text-yellow-400';
      difficultyBorder = 'border-yellow-400/30';
      difficultyShadow = 'shadow-[0_0_20px_rgba(250,204,21,0.15)]';
    } else if (rowIdx >= 14) {
      difficultyColor = 'text-plasma-danger';
      difficultyBorder = 'border-plasma-danger/30';
      difficultyShadow = 'shadow-[0_0_20px_rgba(255,42,109,0.15)]';
    }

    const themeColor = isDemo ? 'text-plasma-accent' : 'text-plasma-accent';
    const activeBorder = isDemo ? 'border-plasma-accent' : 'border-plasma-accent';
    const activeBg = isDemo ? 'bg-plasma-accent/10' : 'bg-plasma-accent/10';
    const activeShadow = 'shadow-[0_0_40px_rgba(0,255,157,0.4)]';

    return (
      <div
        key={rowIdx}
        id={`game-row-${rowIdx}`}
        className={`relative flex items-center justify-center mb-2 transition-all duration-500 ${isActiveRow
          ? 'scale-110 z-30'
          : isPassedRow
            ? 'opacity-30 scale-90'
            : 'opacity-20 grayscale scale-85'
          }`}
      >
        <div className={`flex items-center gap-3 px-5 py-3 border-2 backdrop-blur-xl transition-all duration-300 plasma-card ${isActiveRow
          ? `${activeBg} ${activeBorder} ${activeShadow}`
          : `bg-black/30 ${difficultyBorder} ${difficultyShadow}`
          }`}>

          {/* 배율 */}
          <div className={`w-24 font-mono font-black text-xl text-right transition-all ${isActiveRow
            ? `${themeColor} animate-pulse text-2xl text-glow`
            : isPassedRow
              ? 'text-plasma-accent/50'
              : `${difficultyColor} text-sm`
            }`}>
            {multiplier.toFixed(2)}x
          </div>

          {/* 타일 */}
          <div className="flex gap-2 justify-center">
            {tiles.map((colIdx) => {
              let content = null;
              let tileClass = "bg-plasma-card border-plasma-border hover:border-plasma-muted";

              if (gameState) {
                const status = gameState.revealed?.[rowIdx]?.[colIdx];
                const serverGrid = gameState.grid?.[rowIdx]?.[colIdx];

                if (status === 1) {
                  content = <Gem className="text-plasma-accent w-7 h-7 animate-bounce drop-shadow-[0_0_12px_rgba(0,255,157,0.8)]" />;
                  tileClass = "bg-plasma-accent/20 border-plasma-accent shadow-[0_0_20px_rgba(0,255,157,0.5)]";
                } else if (status === 2) {
                  content = <Skull className="text-plasma-danger w-7 h-7 animate-ping drop-shadow-[0_0_12px_rgba(255,42,109,0.8)]" />;
                  tileClass = "bg-plasma-danger/20 border-plasma-danger shadow-[0_0_25px_rgba(255,42,109,0.5)]";
                } else if (gameState.status !== 'PLAYING' && serverGrid === 1) {
                  content = <Skull className="text-plasma-muted w-5 h-5 opacity-20" />;
                  tileClass = "bg-black/80 border-plasma-border";
                } else if (gameState.status !== 'PLAYING' && serverGrid === 0 && status === 0) {
                  content = <Gem className="text-plasma-muted w-4 h-4 opacity-10" />;
                  tileClass = "bg-black/80 border-plasma-border";
                }
              }

              return (
                <button
                  key={colIdx}
                  onClick={() => isActiveRow && handleTileClick(colIdx)}
                  disabled={!isActiveRow}
                  className={`w-16 h-16 border-2 flex items-center justify-center transition-all duration-300 ${tileClass} ${isActiveRow
                    ? 'cursor-pointer hover:scale-110 hover:-translate-y-1 active:scale-95 shadow-lg hover:shadow-2xl hover:border-plasma-accent'
                    : 'cursor-not-allowed'
                    }`}
                >
                  {content}
                </button>
              );
            })}
          </div>

          {/* 상태 */}
          <div className="w-10 flex justify-center">
            {isPassedRow ? (
              <div className="w-3 h-3 bg-plasma-accent shadow-[0_0_10px_rgba(0,255,157,0.8)] animate-pulse"></div>
            ) : isActiveRow ? (
              <ArrowUp className={`${themeColor} animate-bounce w-7 h-7 drop-shadow-[0_0_8px]`} />
            ) : (
              <Lock className="text-plasma-muted w-5 h-5 opacity-30" />
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderRows = () => {
    const rowsUI = [];
    for (let i = ROWS - 1; i >= 0; i--) {
      rowsUI.push(renderRow(i));
    }
    return rowsUI;
  };

  const scale = useGameScale(1920, 1080);

  return (
    <div className="w-screen h-screen flex flex-col bg-black text-white font-sans overflow-hidden items-center justify-center">

      {/* 배경 */}
      <div className="fixed inset-0 bg-black"></div>
      <div className="fixed inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-plasma-accent/20 via-transparent to-transparent animate-pulse pointer-events-none"></div>

      {/* 그리드 패턴 */}
      <div className="fixed inset-0 opacity-10" style={{
        backgroundImage: 'linear-gradient(rgba(0,255,157,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,157,0.05) 1px, transparent 1px)',
        backgroundSize: '50px 50px'
      }}></div>

      {/* 스케일 적용된 컨테이너 */}
      <div style={{ transform: `scale(${scale})`, width: '1920px', height: '1080px' }} className="relative flex flex-col origin-center">

        {/* 헤더 */}
        {/* 헤더 */}
        <div className="relative z-20 px-6 py-4 border-b border-plasma-border bg-black/80 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto flex justify-between items-center">

            {/* Left: MoreFun */}
            <div className="flex-1 flex justify-start">
              <Link href="/" className="text-2xl font-black text-white hover:text-plasma-accent transition-colors font-display tracking-tighter">
                MoreFun
              </Link>
            </div>

            {/* Center: VERTEX */}
            <div className="flex-1 flex justify-center items-center gap-4">
              <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-plasma-accent to-white tracking-tighter font-display">
                VERTEX
              </h1>
              {gameState && (
                <span className={`px-4 py-1.5 border font-mono text-sm font-bold ${isDemo
                  ? 'text-plasma-accent border-plasma-accent/50 bg-plasma-accent/10'
                  : 'text-plasma-danger border-plasma-danger/50 bg-plasma-danger/10'
                  }`}>
                  {isDemo ? '🎓 DEMO' : '💎 REAL'}
                </span>
              )}
            </div>

            {/* Right: Status */}
            <div className="flex-1 flex justify-end items-center gap-4">
              {gameState?.status === 'BUSTED' && (
                <div className="text-plasma-danger font-black text-2xl animate-pulse drop-shadow-[0_0_20px_rgba(255,42,109,0.8)] font-display">
                  💀 BUSTED
                </div>
              )}

              {(gameState?.status === 'CASHED_OUT' || gameState?.status === 'WON') && (
                <div className="text-plasma-accent font-black text-2xl animate-bounce drop-shadow-[0_0_20px_rgba(0,255,157,0.8)] font-display">
                  🏆 +{gameState.profit.toFixed(4)} M
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 게임 보드 */}
        <div className="flex-1 relative overflow-hidden">
          <div
            ref={scrollContainerRef}
            className="absolute inset-0 overflow-y-auto py-32 px-6"
            style={{ scrollBehavior: 'smooth', scrollbarWidth: 'none' }}
          >
            <div className="max-w-5xl mx-auto min-h-full flex flex-col justify-end items-center space-y-2">
              {renderRows()}
            </div>
          </div>

          {/* 그라디언트 오버레이 */}
          <div className="absolute top-0 left-0 w-full h-40 bg-gradient-to-b from-black via-black/60 to-transparent pointer-events-none z-10"></div>
          <div className="absolute bottom-0 left-0 w-full h-40 bg-gradient-to-t from-black via-black/60 to-transparent pointer-events-none z-10"></div>
        </div>

        {/* 컨트롤 패널 */}
        <div className="relative z-20 px-6 py-6 border-t border-plasma-border bg-black/80 backdrop-blur-xl">
          <div className="max-w-5xl mx-auto">

            {gameState?.status === 'PLAYING' ? (
              <button
                onClick={handleCashOut}
                disabled={gameState.currentLevel === 0}
                className={`w-full py-6 font-black text-4xl shadow-lg transition-all font-display clip-path-button ${gameState.currentLevel > 0
                  ? 'bg-plasma-accent hover:bg-green-400 text-black hover:scale-[1.02] shadow-[0_0_50px_rgba(0,255,157,0.5)] active:scale-[0.98]'
                  : 'bg-plasma-card border border-plasma-muted text-plasma-muted cursor-not-allowed'
                  }`}
              >
                {gameState.currentLevel > 0 ? `💰 CLAIM ${gameState.profit.toFixed(4)} M` : 'SELECT A TILE'}
              </button>
            ) : (
              <div className="flex gap-4 items-stretch">
                {/* Wager */}
                <div className="flex-1 bg-black px-6 py-4 border border-plasma-border flex items-center justify-between focus-within:border-plasma-accent transition-all shadow-inner plasma-card">
                  <span className="text-plasma-muted text-sm font-bold tracking-widest font-mono">WAGER</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={betAmount}
                      onChange={(e) => setBetAmount(Math.max(1, Number(e.target.value)))}
                      className="bg-transparent text-right text-white font-mono font-black text-4xl w-32 outline-none"
                    />
                    <span className="text-plasma-accent text-3xl font-black font-display">M</span>
                  </div>
                </div>

                {/* Shuffle Button */}
                <button
                  onClick={shuffleRows}
                  className="w-16 bg-plasma-card hover:bg-plasma-border text-white font-bold border border-plasma-border transition-all active:scale-95 flex items-center justify-center group shadow-lg clip-path-button"
                  title="Shuffle Layout"
                >
                  <Shuffle size={24} className="text-plasma-muted group-hover:text-plasma-accent transition-colors" />
                </button>

                {/* 버튼들 */}
                <button
                  onClick={() => handleStart(true)}
                  className="w-40 bg-plasma-card hover:bg-plasma-border text-white font-bold border border-plasma-border transition-all active:scale-95 flex flex-col items-center justify-center gap-1 group shadow-lg font-display clip-path-button"
                >
                  {isDemo && gameState ? (
                    <>
                      <RefreshCw size={32} className="text-plasma-accent group-hover:rotate-180 transition-transform duration-500" />
                      <span className="text-sm text-plasma-accent font-bold">RETRY</span>
                    </>
                  ) : (
                    <>
                      <GraduationCap size={32} className="text-plasma-accent group-hover:scale-110 transition" />
                      <span className="text-sm text-plasma-accent font-bold">DEMO</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => handleStart(false)}
                  className="flex-1 bg-plasma-accent hover:bg-green-400 text-black font-black text-4xl shadow-[0_0_40px_rgba(0,255,157,0.5)] hover:shadow-[0_0_60px_rgba(0,255,157,0.7)] transition-all active:scale-95 tracking-wider flex items-center justify-center gap-3 font-display clip-path-button"
                >
                  <PlayCircle size={40} className="text-black" />
                  PLAY
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}