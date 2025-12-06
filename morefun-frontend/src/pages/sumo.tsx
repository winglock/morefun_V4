import React from 'react';
import SumoGame from '../components/games/sumo/SumoGame';

export default function SumoPage() {
  return (
    <div className="h-screen overflow-hidden bg-slate-950 flex flex-col items-center justify-center">
      <SumoGame />
    </div>
  );
}
