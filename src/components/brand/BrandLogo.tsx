'use client';

import React from 'react';
import Link from 'next/link';

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  theme?: 'dark' | 'light';
  className?: string;
  href?: string;
}

const SIZES = {
  xs: { icon: 22, text: 'text-xs', badge: 'text-[9px] px-1 py-0.2' },
  sm: { icon: 28, text: 'text-sm', badge: 'text-[10px] px-1.5 py-0.5' },
  md: { icon: 34, text: 'text-base', badge: 'text-[11px] px-1.5 py-0.5' },
  lg: { icon: 42, text: 'text-xl', badge: 'text-xs px-2 py-0.5' },
  xl: { icon: 54, text: 'text-2xl', badge: 'text-sm px-2.5 py-1' },
} as const;

export function BrandLogo({
  size = 'md',
  showText = true,
  theme = 'dark',
  className = '',
  href,
}: BrandLogoProps) {
  const dimensions = SIZES[size];
  const textColor = theme === 'light' ? 'text-white' : 'text-[var(--mp-ink)]';

  const logoContent = (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      {/* Brand mark lives in /public — no inline SVG in components */}
      <img
        src="/brand-mark.svg"
        alt="MarketPulse AI"
        width={dimensions.icon}
        height={dimensions.icon}
        className="rounded-[var(--mp-radius)]"
      />

      {showText && (
        <div className="flex items-baseline gap-1.5">
          <span className={`font-semibold tracking-tight ${dimensions.text} ${textColor}`}>
            MarketPulse
          </span>
          <span
            className={`font-semibold rounded-[var(--mp-radius)] bg-[var(--mp-brand-soft)] border border-[var(--mp-brand-soft-border)] text-[var(--mp-brand)] leading-none ${dimensions.badge}`}
          >
            AI
          </span>
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center">
        {logoContent}
      </Link>
    );
  }

  return logoContent;
}
