import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

// The official Friendora logo: heart mark, "friendora" wordmark, and tagline
export const Logo: React.FC<LogoProps> = ({ size = 'md', showTagline = false, className = '' }) => {
  const markSize = { sm: 'w-8 h-8', md: 'w-10 h-10', lg: 'w-14 h-14' }[size];
  const wordSize = { sm: 'text-lg', md: 'text-2xl', lg: 'text-3xl md:text-4xl' }[size];

  return (
    <div className={`flex items-center gap-2 select-none min-w-0 ${className}`}>
      <img src="/friendora-mark.png" alt="" aria-hidden="true" className={`${markSize} object-contain shrink-0`} />
      <div className="flex flex-col min-w-0">
        <span className={`font-extrabold tracking-tight leading-none text-slate-900 ${wordSize}`}>friend<span className="text-violet-500">ora</span></span>
        {showTagline && (
          <span className="text-[10px] sm:text-xs font-semibold text-slate-500 tracking-wide mt-0.5 truncate">
            Social for All • AI for Students
          </span>
        )}
      </div>
    </div>
  );
};
