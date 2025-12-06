import React from 'react';
// @ alias 대신 상대 경로를 사용하여 확실하게 파일을 찾습니다.
import BombGame from '../components/games/bomb/BombGame';

export default function BombPage() {
  return (
    <div className="h-screen overflow-hidden flex flex-col pt-10">
      <div className="scanline"></div>
      <h1 className="text-4xl font-black text-center text-transparent bg-clip-text bg-gradient-to-r from-plasma-danger to-orange-600 mb-2 drop-shadow-sm font-display tracking-widest">
        TICK TOCK BOMB 💣
      </h1>
      <p className="text-center text-plasma-muted mb-8 font-medium font-mono">
        Hold for 10% profit/sec. Pass before it explodes!
      </p>
      <div className="flex-1 overflow-hidden">
        <BombGame />
      </div>
    </div>
  );
}