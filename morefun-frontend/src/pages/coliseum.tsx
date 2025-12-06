import React from 'react';
import ColiseumGame from '../components/games/coliseum/ColiseumGame';

export default function ColiseumPage() {
  return (
    <div className="h-screen overflow-hidden flex flex-col">
      <div className="scanline"></div>
      <ColiseumGame />
    </div>
  );
}