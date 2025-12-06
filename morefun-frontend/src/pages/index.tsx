"use client";

import React, { useState, useEffect } from 'react';
import Link from "next/link";

export default function Home() {
  const [currentSection, setCurrentSection] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const [selectedGame, setSelectedGame] = useState(0);
  const [displayText, setDisplayText] = useState('');
  const targetText = 'DOPAMINE';
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';

  const games = [
    {
      id: "deathfun",
      name: "MORE FUN",
      path: "/deathfun",
      active: true,
      colorClass: "purple",
      icon: "💀",
      bgImage: "https://dcimg1.dcinside.com/viewimage.php?id=21b2d229f1dd35bf6db0c4a519c325298cf81e&no=24b0d769e1d32ca73ce886fa11d02831261f1a40c7bf6e9339ab42f5e5a88da0b44bbf19d2f0417315a96ccaa5e4d351d0ee46f4919e43735ea8051f81ebe5116aaf14e5b60d55e96d2c9839129f07ccd22a3553799b595a0699c9ba"
    },
    {
      id: "sumo",
      name: "SUMO",
      path: "/sumo",
      active: true,
      colorClass: "green",
      icon: "🐂",
      bgImage: "https://i.namu.wiki/i/rKBGk3pI-iAXXmMcirSVB9qEyb7YQNaNe3e9BOlQyz-viui8PbmH0EqQWtHFQYco80ZY_38uHKGMYOK1XdaJCA.jpg"
    },
    {
      id: "rektrace",
      name: "REKT RACE",
      path: "/rektrace",
      active: true,
      colorClass: "red",
      icon: "🏎️",
      bgImage: "https://preview.redd.it/which-bad-writing-moment-in-power-had-you-like-this-v0-z5efht9aswta1.jpg?width=1080&crop=smart&auto=webp&s=dffb649ecc403ca8df82dde6fcff48848e33d27d"
    },
    {
      id: "bomb",
      name: "BOMB",
      path: "/bomb",
      active: true,
      colorClass: "pink",
      icon: "💣",
      bgImage: "https://www.nationalww2museum.org/sites/default/files/styles/wide_medium/public/2020-08/Toll%20cover%20Image%20-%20courtesy%20Harry%20S.%20Truman%20Library%20and%20Museum.jpg"
    },
    {
      id: "coliseum",
      name: "COLISEUM",
      path: "/coliseum",
      active: true,
      colorClass: "cyan",
      icon: "⚔️",
      bgImage: "https://f8n-production-collection-assets.imgix.net/0x969C17995477cBfd8114532b41d6805eA44e17a9/2/QmP2cHhpDVCr6ojA3DKB2sMoGCQ2p4pH4wpdbdgsGBCtXy/nft.jpg"
    },
  ];

  const getColorClasses = (color: string) => {
    const colorMap: Record<string, {
      text: string;
      border: string;
      bg: string;
      gradient: string;
      glow: string;
    }> = {
      purple: {
        text: "text-neon-purple",
        border: "border-neon-purple",
        bg: "bg-neon-purple",
        gradient: "from-neon-purple to-purple-900",
        glow: "shadow-neon-purple/50"
      },
      green: {
        text: "text-neon-green",
        border: "border-neon-green",
        bg: "bg-neon-green",
        gradient: "from-neon-green to-green-900",
        glow: "shadow-neon-green/50"
      },
      red: {
        text: "text-neon-red",
        border: "border-neon-red",
        bg: "bg-neon-red",
        gradient: "from-neon-red to-red-900",
        glow: "shadow-neon-red/50"
      },
      pink: {
        text: "text-neon-pink",
        border: "border-neon-pink",
        bg: "bg-neon-pink",
        gradient: "from-neon-pink to-pink-900",
        glow: "shadow-neon-pink/50"
      },
      cyan: {
        text: "text-neon-cyan",
        border: "border-neon-cyan",
        bg: "bg-neon-cyan",
        gradient: "from-neon-cyan to-cyan-900",
        glow: "shadow-neon-cyan/50"
      }
    };
    return colorMap[color] || colorMap.purple;
  };

  // DOPAMINE 글자 애니메이션 효과
  useEffect(() => {
    let iteration = 0;
    let intervalId: NodeJS.Timeout;

    const animateText = () => {
      intervalId = setInterval(() => {
        setDisplayText(prev => {
          return targetText
            .split('')
            .map((letter, index) => {
              if (index < iteration) {
                return targetText[index];
              }
              return characters[Math.floor(Math.random() * characters.length)];
            })
            .join('');
        });

        if (iteration >= targetText.length) {
          clearInterval(intervalId);
        }

        iteration += 1 / 3;
      }, 30);
    };

    // 컴포넌트 마운트 시 애니메이션 시작
    animateText();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (isScrolling) return;

      e.preventDefault();

      if (e.deltaY > 0 && currentSection < 1) {
        // 스크롤 다운
        setCurrentSection(1);
        setIsScrolling(true);
        setTimeout(() => setIsScrolling(false), 1000);
      } else if (e.deltaY < 0 && currentSection > 0) {
        // 스크롤 업
        setCurrentSection(0);
        setIsScrolling(true);
        setTimeout(() => setIsScrolling(false), 1000);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      window.removeEventListener('wheel', handleWheel);
    };
  }, [currentSection, isScrolling]);

  const currentGame = games[selectedGame];
  const currentColors = getColorClasses(currentGame.colorClass);

  return (
    <div className="relative overflow-hidden h-screen">
      {/* Fixed Background - 항상 보이는 배경 */}
      <div className="fixed inset-0 z-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-neon-purple to-neon-pink rounded-full blur-[150px] opacity-20 pointer-events-none animate-pulse"></div>
        <div className="absolute top-1/4 right-1/4 w-[300px] h-[300px] bg-gradient-to-tr from-neon-cyan to-neon-green rounded-full blur-[120px] opacity-15 pointer-events-none animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Section 1: Hero - TRADING IS DOPAMINE */}
      <section
        className="fixed inset-0 flex items-center justify-center transition-all duration-1000 ease-in-out"
        style={{
          transform: currentSection === 0 ? 'translateY(0)' : 'translateY(-100vh)',
          opacity: currentSection === 0 ? 1 : 0,
          zIndex: currentSection === 0 ? 20 : 10,
        }}
      >
        <div className="relative z-20 text-center">
          <h1 className="text-6xl md:text-9xl font-black mb-6 tracking-tighter leading-none drop-shadow-2xl">
            <span className="block text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400">TRADING IS</span>
            <span className="block text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400">
              {displayText}
            </span>
          </h1>

          <p className="text-gray-300 text-lg md:text-2xl max-w-2xl mx-auto mb-10 font-light drop-shadow-md">
            <span className="text-neon-cyan font-bold">Web 2.5</span> Hybrid Arcade.<br />
            Trust your <span className="text-neon-pink font-bold">instincts</span>.
          </p>

          {/* Scroll Indicator */}
          <div className="mt-16 flex flex-col items-center gap-3 animate-bounce">
            <span className="text-gray-400 text-sm font-mono">SCROLL DOWN</span>
            <svg className="w-6 h-6 text-neon-purple" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </section>

      {/* Section 2: Products Section - Full Screen */}
      <section
        className="fixed inset-0 transition-all duration-1000 ease-in-out"
        style={{
          transform: currentSection === 1 ? 'translateY(0)' : 'translateY(100vh)',
          opacity: currentSection === 1 ? 1 : 0,
          zIndex: currentSection === 1 ? 20 : 10,
        }}
      >
        <div className="h-full w-full flex">
          {/* Left Sidebar - Game Selection */}
          <div className="w-24 md:w-96 h-full bg-black/40 backdrop-blur-xl border-r border-white/10 flex flex-col pt-24 pb-8 z-30">
            {/* Header */}
            <div className="px-4 md:px-8 mb-8">
              <h2 className="text-xl md:text-2xl font-black text-white tracking-tight mb-1">
                <span className="text-neon-purple">SELECT</span> GAME
              </h2>
              <p className="text-xs text-gray-500 font-mono hidden md:block">Choose your adrenaline</p>
            </div>

            {/* Game List */}
            <div className="flex-1 flex flex-col gap-3 px-3 md:px-6 overflow-y-auto">
              {games.map((game, index) => {
                const colors = getColorClasses(game.colorClass);
                const isSelected = selectedGame === index;

                return (
                  <button
                    key={game.id}
                    onClick={() => setSelectedGame(index)}
                    className={`
                      relative group flex items-center gap-4 p-4 md:p-5 rounded-2xl 
                      transition-all duration-500 cursor-pointer
                      ${isSelected
                        ? `bg-gradient-to-r ${colors.gradient} shadow-2xl ${colors.glow} scale-105`
                        : 'hover:bg-white/5 hover:scale-102'
                      }
                    `}
                  >
                    {/* Selection Indicator Bar */}
                    <div className={`
                      absolute left-0 top-1/2 -translate-y-1/2 w-1.5 rounded-r-full transition-all duration-500
                      ${isSelected ? `h-12 ${colors.bg} shadow-lg ${colors.glow}` : 'h-0'}
                    `}></div>

                    {/* Icon */}
                    <div className={`
                      text-3xl md:text-4xl transition-all duration-300
                      ${isSelected ? 'scale-110' : 'group-hover:scale-105'}
                    `}>
                      {game.icon}
                    </div>

                    {/* Game Info - Hidden on mobile */}
                    <div className="hidden md:block text-left flex-1">
                      <p className={`
                        font-black text-base md:text-lg tracking-wide transition-colors mb-1
                        ${isSelected ? 'text-white' : 'text-gray-400 group-hover:text-white'}
                      `}>
                        {game.name}
                      </p>
                      <div className="flex items-center gap-2">
                        <div className={`
                          w-2 h-2 rounded-full transition-all
                          ${game.active
                            ? `${colors.bg} animate-pulse`
                            : 'bg-gray-600'
                          }
                        `}></div>
                        <p className={`
                          text-xs font-mono
                          ${isSelected ? 'text-white/80' : 'text-gray-600'}
                        `}>
                          {game.active ? 'LIVE NOW' : 'COMING SOON'}
                        </p>
                      </div>
                    </div>

                    {/* Arrow Indicator */}
                    <div className={`
                      hidden md:block transition-all duration-300
                      ${isSelected ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2'}
                    `}>
                      <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>

                    {/* Hover Glow Effect */}
                    <div className={`
                      absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300
                      ${!isSelected && 'bg-gradient-to-r from-white/5 to-transparent'}
                    `}></div>
                  </button>
                );
              })}
            </div>

            {/* Footer Stats */}
            <div className="px-4 md:px-8 pt-6 border-t border-white/10 mt-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 font-mono">ACTIVE GAMES</span>
                  <span className="text-sm font-black text-neon-green">5/5</span>
                </div>
                <div className="flex items-center justify-between hidden md:flex">
                  <span className="text-xs text-gray-500 font-mono">STATUS</span>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-neon-green rounded-full animate-pulse"></div>
                    <span className="text-xs font-mono text-neon-green">ONLINE</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Content Area - Selected Game Preview - 투명 배경 */}
          <div className="flex-1 h-full relative overflow-hidden">
            {/* Background Image Overlay with Transition */}
            {games.map((game, index) => (
              <div
                key={game.id}
                className={`
                  absolute inset-0 transition-all duration-700 ease-out
                  ${selectedGame === index
                    ? 'opacity-100 scale-100'
                    : 'opacity-0 scale-105'
                  }
                `}
              >
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-20"
                  style={{ backgroundImage: `url('${game.bgImage}')` }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-transparent"></div>
              </div>
            ))}

            {/* Game Preview Content */}
            <div className="relative z-10 h-full flex flex-col justify-center p-8 md:p-16">
              <div className="transition-all duration-500 ease-out">
                {/* Game Badge */}
                <div className={`
                  inline-flex items-center gap-3 px-5 py-3 rounded-full 
                  border-2 ${currentColors.border} bg-black/50 backdrop-blur-md mb-8
                  shadow-lg ${currentColors.glow}
                `}>
                  <span className="text-3xl">{currentGame.icon}</span>
                  <span className={`text-sm font-mono font-bold ${currentColors.text}`}>
                    {currentGame.active ? '● LIVE NOW' : '○ COMING SOON'}
                  </span>
                </div>

                {/* Game Title */}
                <h1
                  className="text-5xl md:text-8xl lg:text-9xl font-black text-white mb-8 tracking-tighter italic leading-none"
                  style={{
                    textShadow: `0 0 60px ${currentColors.glow}`
                  }}
                >
                  {currentGame.name}
                </h1>

                {/* Play Button */}
                <Link href={currentGame.active ? currentGame.path : "#"}>
                  <button className={`
                    group relative px-10 py-5 md:px-14 md:py-6 rounded-2xl font-black text-lg md:text-2xl
                    bg-gradient-to-r ${currentColors.gradient}
                    hover:scale-105 active:scale-95
                    transition-all duration-300
                    shadow-2xl ${currentColors.glow}
                    border-2 ${currentColors.border}
                  `}>
                    <span className="relative z-10 flex items-center gap-4">
                      {currentGame.active ? 'PLAY NOW' : 'COMING SOON'}
                      <svg className="w-7 h-7 group-hover:translate-x-2 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </span>
                    <div className="absolute inset-0 rounded-2xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  </button>
                </Link>

                {/* Quick Stats */}
                <div className="flex gap-6 md:gap-10 mt-12 md:mt-16">
                  <div className="text-center">
                    <p className={`text-3xl md:text-4xl font-black ${currentColors.text}`}>24K+</p>
                    <p className="text-xs text-gray-400 font-mono mt-2">PLAYERS</p>
                  </div>
                  <div className="text-center">
                    <p className={`text-3xl md:text-4xl font-black ${currentColors.text}`}>$2.5M</p>
                    <p className="text-xs text-gray-400 font-mono mt-2">VOLUME</p>
                  </div>
                  <div className="text-center">
                    <p className={`text-3xl md:text-4xl font-black ${currentColors.text}`}>∞</p>
                    <p className="text-xs text-gray-400 font-mono mt-2">FUN</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Scroll Up Indicator */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 animate-bounce opacity-50 hover:opacity-100 transition-opacity">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
              <span className="text-gray-400 text-sm font-mono">BACK TO TOP</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section Indicator */}
      <div className="fixed right-8 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-4">
        <button
          onClick={() => setCurrentSection(0)}
          className={`w-3 h-3 rounded-full transition-all duration-300 ${currentSection === 0
              ? 'bg-neon-purple scale-125 shadow-lg shadow-neon-purple/50'
              : 'bg-white/30 hover:bg-white/50'
            }`}
          aria-label="Go to hero section"
        />
        <button
          onClick={() => setCurrentSection(1)}
          className={`w-3 h-3 rounded-full transition-all duration-300 ${currentSection === 1
              ? 'bg-neon-purple scale-125 shadow-lg shadow-neon-purple/50'
              : 'bg-white/30 hover:bg-white/50'
            }`}
          aria-label="Go to products section"
        />
      </div>
    </div>
  );
}