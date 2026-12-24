import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

interface MobileHeaderProps {
  onToggleSidebar?: () => void;
  onOpenLoginModal?: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = () => {
  const { t } = useLanguage();

  return (
    <header className="lg:hidden sticky top-0 z-20 bg-duc-blue text-white shadow-md border-b border-duc-gold/30">
      <div className="px-3 sm:px-4 h-16 sm:h-18 flex items-center justify-center">
        {/* Brand Logo & Name Centered, Bold & Moderately Large */}
        <Link to="/" className="flex items-center gap-3 min-w-0 max-w-full group">
          <div className="relative p-1.5 rounded-2xl bg-gradient-to-br from-duc-gold/30 via-white/10 to-duc-navy/60 border border-duc-gold/50 shadow-[0_0_14px_rgba(197,168,128,0.35)] shrink-0 transition-transform duration-300 group-hover:scale-105">
            <img
              src="/logo.png"
              alt="DUC Logo"
              className="w-10 h-10 sm:w-11 sm:h-11 object-contain animate-pulseGlow"
            />
          </div>
          <div className="min-w-0 text-left">
            <div className="font-black text-xs sm:text-sm leading-normal py-0.5 uppercase tracking-wider truncate bg-gradient-to-r from-white via-amber-200 to-white bg-[length:200%_auto] bg-clip-text text-transparent animate-shimmer-text drop-shadow-sm">
              {t.institutionName}
            </div>
            <div className="text-[11px] sm:text-xs text-duc-gold font-bold leading-tight mt-0.5 truncate">
              {t.systemTitle}
            </div>
          </div>
        </Link>
      </div>
    </header>
  );
};


