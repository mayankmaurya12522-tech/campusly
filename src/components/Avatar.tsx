import React, { useState } from 'react';
import { getInitials, isSafeMediaUrl } from '../utils/validation';
import type { PresenceStatus } from '../types/campus';

const PALETTE = [
  'bg-[#E0E7FF] text-[#3730A3] dark:bg-[#312E81]/60 dark:text-[#C7D2FE]',
  'bg-[#DBEAFE] text-[#1E40AF] dark:bg-[#1E3A8A]/60 dark:text-[#BFDBFE]',
  'bg-[#D1FAE5] text-[#065F46] dark:bg-[#064E3B]/60 dark:text-[#A7F3D0]',
  'bg-[#FEF3C7] text-[#92400E] dark:bg-[#78350F]/60 dark:text-[#FDE68A]',
  'bg-[#FCE7F3] text-[#9D174D] dark:bg-[#831843]/60 dark:text-[#FBCFE8]',
  'bg-[#E2E8F0] text-[#334155] dark:bg-[#334155]/70 dark:text-[#E2E8F0]',
];

function colorFor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  presence?: PresenceStatus;
  ring?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  size = 'md',
  presence,
  ring = false,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src && isSafeMediaUrl(src) && !failed);
  const sizeClass = SIZE_MAP[size];

  return (
    <div className={`relative shrink-0 inline-flex ${className}`}>
      <div
        className={`${sizeClass} rounded-full overflow-hidden flex items-center justify-center font-semibold select-none ${
          ring ? 'ring-2 ring-[#3B4CCA] ring-offset-2 ring-offset-white dark:ring-[#6E7FF3] dark:ring-offset-[#161B22]' : ''
        } ${showImage ? 'bg-slate-200 dark:bg-slate-800' : colorFor(name)}`}
      >
        {showImage ? (
          <img
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{getInitials(name)}</span>
        )}
      </div>
      {presence && presence !== 'offline' && (
        <span
          aria-label={presence === 'online' ? 'Online' : 'Away'}
          className={`absolute bottom-0 right-0 block w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#161B22] ${
            presence === 'online' ? 'bg-emerald-500' : 'bg-amber-400'
          }`}
        />
      )}
    </div>
  );
};
