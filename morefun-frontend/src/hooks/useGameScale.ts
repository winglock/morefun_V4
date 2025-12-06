import React, { useState, useEffect } from 'react';

export function useGameScale(targetWidth: number = 1920, targetHeight: number = 1080) {
    const [scale, setScale] = useState(1);

    useEffect(() => {
        const handleResize = () => {
            const windowWidth = window.innerWidth;
            const windowHeight = window.innerHeight;

            const widthScale = windowWidth / targetWidth;
            const heightScale = windowHeight / targetHeight;

            // 화면에 꽉 차게 하되 비율 유지 (더 작은 쪽 기준)
            // 여백을 조금 두기 위해 0.95 곱함
            const newScale = Math.min(widthScale, heightScale) * 0.95;

            setScale(newScale);
        };

        window.addEventListener('resize', handleResize);
        handleResize(); // 초기 실행

        return () => window.removeEventListener('resize', handleResize);
    }, [targetWidth, targetHeight]);

    return scale;
}
