import React, { useEffect, useRef, memo } from 'react';

function TradingViewChart() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      "autosize": true,
      "symbol": "BINANCE:BTCUSDT",
      "interval": "1", // 1분봉 (무료 위젯 한계로 초단위는 제한될 수 있음, 1분봉이 최선)
      "timezone": "Etc/UTC",
      "theme": "dark",
      "style": "1",
      "locale": "en",
      "enable_publishing": false,
      "backgroundColor": "rgba(0, 0, 0, 1)", // 완전 검정 배경
      "gridColor": "rgba(255, 255, 255, 0.05)",
      "hide_top_toolbar": true, // 심플하게
      "hide_legend": false,
      "save_image": false,
      "calendar": false,
      "hide_volume": true,
      "support_host": "https://www.tradingview.com"
    });

    // 중복 생성 방지
    container.current.innerHTML = '';
    container.current.appendChild(script);
  }, []);

  return (
    <div className="w-full h-full relative border border-plasma-border shadow-2xl plasma-card">
      <div className="absolute inset-0 z-0" ref={container} />
      {/* 네온 오버레이 (차트 위에 은은한 빛) */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-transparent to-black/50 z-10"></div>
    </div>
  );
}

export default memo(TradingViewChart);