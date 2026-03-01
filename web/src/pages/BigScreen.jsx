import { useNavigate } from 'react-router-dom';
import { ParticleBackground } from '@/components/bigscreen/ParticleBackground';
// NeonCard imported in child components
import { SystemOverview } from '@/components/bigscreen/SystemOverview';
import { AlertMarquee } from '@/components/bigscreen/AlertMarquee';
import { SensorGaugePanel } from '@/components/bigscreen/SensorGaugePanel';
import { RealtimeTrendChart } from '@/components/bigscreen/RealtimeTrendChart';
import { DeviceDistribution } from '@/components/bigscreen/DeviceDistribution';
import { useAutoScale } from '@/hooks/useAutoScale';
import { useFullscreen } from '@/hooks/useFullscreen';
import { Thermometer, Maximize2, Minimize2, LogIn } from 'lucide-react';

// 颜色配置
const cyan = {
  text: 'text-cyan-400',
  bg: 'rgba(6, 182, 212, 0.15)',
  hoverBg: 'rgba(6, 182, 212, 0.25)',
  border: 'rgba(6, 182, 212, 0.4)',
  glow: 'rgba(6, 182, 212, 0.3)',
};

const blue = {
  text: 'text-blue-400',
  bg: 'rgba(59, 130, 246, 0.15)',
  hoverBg: 'rgba(59, 130, 246, 0.25)',
  border: 'rgba(59, 130, 246, 0.4)',
  glow: 'rgba(59, 130, 246, 0.3)',
};

const purple = {
  text: 'text-purple-400',
  bg: 'rgba(168, 85, 247, 0.15)',
  hoverBg: 'rgba(168, 85, 247, 0.25)',
  border: 'rgba(168, 85, 247, 0.4)',
  glow: 'rgba(168, 85, 247, 0.3)',
};

// 科技感按钮组件
function NeonButton({
  children,
  onClick,
  color = 'cyan',
  className = '',
}) {
  const colorMap = {
    cyan,
    blue,
    purple,
  };

  const c = colorMap[color];

  return (
    <button
      onClick={onClick}
      className={`
        relative px-4 py-2 rounded-lg font-medium text-sm
        transition-all duration-300 ease-out
        flex items-center gap-2
        ${c.text}
        ${className}
      `}
      style={{
        background: c.bg,
        border: `1px solid ${c.border}`,
        boxShadow: `0 0 10px ${c.glow}, inset 0 0 10px ${c.glow}`,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = c.hoverBg;
        e.currentTarget.style.boxShadow = `0 0 20px ${c.glow}, inset 0 0 15px ${c.glow}`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = c.bg;
        e.currentTarget.style.boxShadow = `0 0 10px ${c.glow}, inset 0 0 10px ${c.glow}`;
      }}
    >
      {children}
    </button>
  );
}

// 静态配置对象，避免每次渲染创建新对象
const SCALE_CONFIG = { baseWidth: 1920, baseHeight: 1080 };
const BASE_WIDTH = 1920;
const BASE_HEIGHT = 1080;

export function BigScreen() {
  const { scale } = useAutoScale(SCALE_CONFIG);
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const navigate = useNavigate();

  return (
    <div className="w-screen h-screen overflow-hidden bg-slate-950 relative">
      {/* 粒子背景 */}
      <ParticleBackground />

      {/* 自适应缩放容器 - 使用 scale 确保内容完全显示在屏幕内 */}
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: 'center center',
          width: BASE_WIDTH,
          height: BASE_HEIGHT,
        }}
      >
        {/* 主布局 */}
        <div
          className="w-full h-full p-4 grid gap-4"
          style={{
            display: 'grid',
            gridTemplateRows: '60px 50px 150px 1fr',
            gridTemplateColumns: '320px 1fr 280px',
            gridTemplateAreas: `
              "header header header"
              "alert alert alert"
              "stats stats stats"
              "left center right"
            `,
          }}
        >
          {/* 顶部导航栏 */}
          <div
            className="px-6 flex items-center justify-between w-full"
            style={{ 
              gridArea: 'header',
              background: 'rgba(15, 23, 42, 0.4)',
              border: '1px solid rgba(6, 182, 212, 0.3)',
              borderRadius: '0.75rem',
              boxShadow: '0 0 20px rgba(6, 182, 212, 0.2), inset 0 0 20px rgba(6, 182, 212, 0.05)',
            }}
          >
            {/* 左侧：Logo 和标题 */}
            <div className="flex items-center gap-4 flex-shrink-0">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center border border-cyan-500/30">
                <Thermometer className="w-6 h-6 text-cyan-400" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white tracking-wider">
                  无线温度监控系统
                </h1>
                <p className="text-xs text-cyan-400/60">
                  Wireless Temperature Monitoring System
                </p>
              </div>
            </div>

            {/* 右侧：按钮组 */}
            <div className="flex items-center gap-3 flex-shrink-0">
              {/* 全屏按钮 */}
              <NeonButton
                onClick={toggleFullscreen}
                color="blue"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
                <span>{isFullscreen ? '退出全屏' : '全屏'}</span>
              </NeonButton>

              {/* 登录按钮 */}
              <NeonButton
                onClick={() => navigate('/login')}
                color="cyan"
              >
                <LogIn className="w-4 h-4" />
                <span>管理登录</span>
              </NeonButton>
            </div>
          </div>

          {/* 告警跑马灯 */}
          <div style={{ gridArea: 'alert' }}>
            <AlertMarquee />
          </div>

          {/* 系统总览统计 */}
          <div style={{ gridArea: 'stats' }}>
            <SystemOverview />
          </div>

          {/* 左侧：传感器仪表盘 */}
          <div style={{ gridArea: 'left' }} className="h-full min-h-0">
            <SensorGaugePanel />
          </div>

          {/* 中间：实时温度趋势 */}
          <div style={{ gridArea: 'center' }} className="h-full min-h-0">
            <RealtimeTrendChart />
          </div>

          {/* 右侧：设备分布 */}
          <div style={{ gridArea: 'right' }} className="h-full min-h-0">
            <DeviceDistribution />
          </div>
        </div>
      </div>

    </div>
  );
}
