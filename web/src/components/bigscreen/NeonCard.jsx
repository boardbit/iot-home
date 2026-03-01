import { cn } from '@/lib/utils';

// 颜色定义
const blue = {
  border: 'rgba(59, 130, 246, 0.5)',
  shadow: 'rgba(59, 130, 246, 0.3)',
  inset: 'rgba(59, 130, 246, 0.1)',
};

const cyan = {
  border: 'rgba(6, 182, 212, 0.5)',
  shadow: 'rgba(6, 182, 212, 0.3)',
  inset: 'rgba(6, 182, 212, 0.1)',
};

const purple = {
  border: 'rgba(168, 85, 247, 0.5)',
  shadow: 'rgba(168, 85, 247, 0.3)',
  inset: 'rgba(168, 85, 247, 0.1)',
};

const orange = {
  border: 'rgba(249, 115, 22, 0.5)',
  shadow: 'rgba(249, 115, 22, 0.3)',
  inset: 'rgba(249, 115, 22, 0.1)',
};

const red = {
  border: 'rgba(239, 68, 68, 0.5)',
  shadow: 'rgba(239, 68, 68, 0.3)',
  inset: 'rgba(239, 68, 68, 0.1)',
};

const green = {
  border: 'rgba(34, 197, 94, 0.5)',
  shadow: 'rgba(34, 197, 94, 0.3)',
  inset: 'rgba(34, 197, 94, 0.1)',
};

const low = {
  shadow: 10,
  inset: 5,
};

const medium = {
  shadow: 20,
  inset: 10,
};

const high = {
  shadow: 40,
  inset: 20,
};

const colorMap = {
  blue,
  cyan,
  purple,
  orange,
  red,
  green,
};

const intensityMap = {
  low,
  medium,
  high,
};

export function NeonCard({
  children,
  className,
  color = 'cyan',
  glowIntensity = 'medium',
  style,
}) {
  const colors = colorMap[color];
  const intensity = intensityMap[glowIntensity];

  return (
    <div
      className={cn(
        'relative rounded-xl backdrop-blur-sm transition-all duration-300',
        'bg-slate-900/40',
        className
      )}
      style={{
        border: `1px solid ${colors.border}`,
        boxShadow: `
          0 0 ${intensity.shadow}px ${colors.shadow},
          inset 0 0 ${intensity.inset}px ${colors.inset}
        `,
        ...style,
      }}
    >
      {/* 发光动画效果 */}
      <div
        className="absolute inset-0 rounded-xl animate-pulse opacity-50"
        style={{
          boxShadow: `0 0 ${intensity.shadow * 0.5}px ${colors.shadow}`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
