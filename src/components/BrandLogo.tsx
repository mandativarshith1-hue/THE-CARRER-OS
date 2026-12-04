import React from 'react';

export const BrandLogo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} relative rounded-xl bg-gradient-to-br from-[#A855F7] via-[#EC4899] via-[#3B82F6] to-[#06B6D4] p-[1.5px] shadow-[0_0_20px_-4px_rgba(168,85,247,0.55)]`}
      >
        <div className="w-full h-full rounded-[10px] bg-[#070711] flex items-center justify-center">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="w-5 h-5"
            aria-hidden="true"
          >
            <circle cx="16" cy="16" r="10" stroke="url(#cosGrad)" strokeWidth="2" strokeDasharray="4 2" />
            <circle cx="16" cy="16" r="4.5" fill="url(#cosGrad)" />
            <circle cx="24" cy="9" r="2.2" fill="#06B6D4" />
            <defs>
              <linearGradient id="cosGrad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                <stop stopColor="#A855F7" />
                <stop offset="0.35" stopColor="#EC4899" />
                <stop offset="0.7" stopColor="#3B82F6" />
                <stop offset="1" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`font-display font-semibold tracking-tight text-[#F8FAFC] ${textSize}`}>
          Career<span className="neon-rainbow-text">OS</span>
        </span>
        {size !== 'sm' && (
          <span className="text-[10px] tracking-wide text-[#A1A1AA] mt-0.5">
            AI Career Companion
          </span>
        )}
      </div>
    </div>
  );
};
