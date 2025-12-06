// frontend/src/pages/rektrace.tsx
import React from 'react';
import RektGame from '../components/games/rektrace/RektGame';

export default function RektPage() {
  return (
    <div className="h-screen overflow-hidden flex flex-col">
      <div className="scanline"></div>
      <RektGame />
    </div>
  );
}