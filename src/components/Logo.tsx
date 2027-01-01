import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

// The official Friendora logo: heart mark, "friendora" wordmark, and tagline
// The StudyHub Chat app shows its own name; the Friendora app is unchanged
const STUDYHUB = (import.meta as any).env?.VITE_APP_MODE === 'messenger';

export const Logo: React.FC<LogoProps> = ({ size = 'md', showTagline = false, className = '' }) => {
  if (STUDYHUB) {
    const textSize = { sm: 'text-lg', md: 'text-2xl', lg: 'text-3xl md:text-4xl' }[size];
    const mark = { sm: 'w-8 h-8', md: 'w-10 h-10', lg: 'w-14 h-14' }[size];
    return (
      <div className={`flex items-center gap-2 select-none min-w-0 ${className}`}>
        <span className={`${mark} rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-1/2 h-1/2 text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </span>
        <div className="flex flex-col min-w-0">
          <span className={`font-extrabold tracking-tight leading-none text-slate-900 whitespace-nowrap ${textSize}`}>
            StudyHub <span className="text-violet-500">Chat</span>
          </span>
          {showTagline && (
            <span className="text-[10px] sm:text-xs font-semibold text-slate-500 tracking-wide mt-0.5 truncate">Study together, chat anywhere</span>
          )}
        </div>
      </div>
    );
  }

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
