import { ReactNode } from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  animate?: boolean;
  onClick?: () => void;
  id?: string;
  key?: string | number;
}

export default function GlassCard({ children, className = '', onClick, id }: GlassCardProps) {
  return (
    <div
      id={id || `glass_${Math.random().toString(36).substr(2, 9)}`}
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-white/2 backdrop-blur-md shadow-xl transition-all duration-300 ${
        onClick ? 'cursor-pointer hover:-translate-y-1 hover:border-emerald-500/30 hover:shadow-emerald-950/25 hover:shadow-xl' : ''
      } ${className}`}
    >
      {/* Subtle shine light effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/0 pointer-events-none" />
      <div className="relative z-10 w-full h-full">
        {children}
      </div>
    </div>
  );
}
