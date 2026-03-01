import { useEffect, useState, useCallback } from 'react';

// 立即计算 scale，无延迟
function calculateScale(baseWidth, baseHeight) {
  if (typeof window === 'undefined') return 1;
  const scaleX = window.innerWidth / baseWidth;
  const scaleY = window.innerHeight / baseHeight;
  return Math.min(scaleX, scaleY);
}

export function useAutoScale(config = { baseWidth: 1920, baseHeight: 1080 }) {
  // 立即计算初始 scale，避免第一帧溢出
  const [scale, setScale] = useState(() => calculateScale(config.baseWidth, config.baseHeight));
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1920,
    height: typeof window !== 'undefined' ? window.innerHeight : 1080,
  });

  const calcScale = useCallback(() => {
    const { baseWidth, baseHeight } = config;
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    const newScale = Math.min(windowWidth / baseWidth, windowHeight / baseHeight);

    setScale(newScale);
    setWindowSize({ width: windowWidth, height: windowHeight });
  }, [config.baseWidth, config.baseHeight]);

  useEffect(() => {
    // 监听窗口变化 - 使用节流
    let resizeTimeout;
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(calcScale, 100);
    };

    window.addEventListener('resize', handleResize);

    // 监听全屏变化
    const handleFullscreenChange = () => {
      setTimeout(calcScale, 200);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      clearTimeout(resizeTimeout);
    };
  }, [calcScale]);

  return { scale, windowSize };
}
