import React, { useEffect, useState } from 'react';
import { useWallet } from '../../context/WalletContext';
import { Wallet, ChevronDown } from 'lucide-react';

export default function WalletConnect() {
  const { connectWallet, account, balance, isConnected } = useWallet();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  // [상태 1] 연결되지 않음
  if (!isConnected) {
    return (
      <button
        onClick={connectWallet}
        className="plasma-btn flex items-center gap-2 hover:shadow-[0_0_15px_rgba(0,255,157,0.3)]"
      >
        <Wallet size={16} />
        <span>CONNECT WALLET</span>
      </button>
    );
  }

  // [상태 2] 연결됨 (단위 변경: ETH -> M)
  return (
    <button className="flex items-center gap-4 pl-4 pr-1 py-1 border border-plasma-border bg-plasma-card hover:border-plasma-accent transition-all duration-300 cursor-default group">
      {/* 잔액 표시 */}
      <div className="hidden md:flex flex-col items-end text-right">
        <span className="text-[10px] font-mono text-plasma-muted tracking-widest">BALANCE</span>
        <span className="text-sm font-bold font-mono text-plasma-accent text-glow">
          {balance} M
        </span>
      </div>

      {/* 주소 및 아바타 컨테이너 */}
      <div className="flex items-center gap-2 bg-black/50 px-3 py-2 border-l border-plasma-border group-hover:bg-plasma-accent/10 transition-colors">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-plasma-accent opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-plasma-accent"></span>
        </span>

        <span className="font-mono text-sm font-bold text-white">
          {account?.slice(0, 6)}...{account?.slice(-4)}
        </span>

        <div className="w-6 h-6 bg-gradient-to-tr from-plasma-accent to-plasma-danger opacity-80"></div>
      </div>
    </button>
  );
}