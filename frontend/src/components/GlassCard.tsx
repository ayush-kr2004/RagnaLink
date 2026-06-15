import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverGlow?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  onClick,
  hoverGlow = false
}) => {
  return (
    <div
      onClick={onClick}
      className={`glass-panel rounded-2xl p-6 transition-all duration-300 ${
        onClick ? 'cursor-pointer select-none active:scale-[0.98]' : ''
      } ${
        hoverGlow
          ? 'hover:shadow-[0_0_25px_rgba(99,102,241,0.15)] hover:border-indigo-500/20'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
export default GlassCard;
