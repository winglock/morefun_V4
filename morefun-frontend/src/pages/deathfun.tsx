import React from 'react';
import DeathFunBoard from '../components/games/deathfun/GameBoard'; // 경로 수정됨

export default function DeathFunPage() {
  return (
    <div className="h-screen overflow-hidden relative">
      <div className="scanline"></div>
      <DeathFunBoard />
    </div>
  );
}
