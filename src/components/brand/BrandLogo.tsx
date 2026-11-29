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

export function BrandLogo({
  size = 'md',
  showText = true,
  theme = 'dark',
  className = '',
  href,
}: BrandLogoProps) {
  // Dimensions
  const dimensions = {
    xs: { icon: 22, text: 'text-xs', badge: 'text-[9px] px-1 py-0.2' },
    sm: { icon: 28, text: 'text-sm', badge: 'text-[10px] px-1.5 py-0.5' },
    md: { icon: 34, text: 'text-base', badge: 'text-[11px] px-1.5 py-0.5' },
    lg: { icon: 42, text: 'text-xl', badge: 'text-xs px-2 py-0.5' },
    xl: { icon: 54, text: 'text-2xl', badge: 'text-sm px-2.5 py-1' },
  }[size];

  const textColor = theme === 'light' ? 'text-white' : 'text-slate-900';
  const pulseColor = theme === 'light' ? 'text-slate-300' : 'text-slate-500';

  const logoContent = (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* High-Impact Geometric Pulse Emblem */}
      <div
        className="relative flex items-center justify-center rounded-xl shadow-md transition-transform hover:scale-105"
        style={{
          width: dimensions.icon,
          height: dimensions.icon,
          background: 'linear-gradient(135deg, #0052CC 0%, #0747A6 45%, #00B8D9 100%)',
        }}
      >
        {/* Glowing backdrop halo */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-tr from-[#0052CC] to-[#00C7E6] opacity-30 blur-xs" />

        {/* Vector Telemetry Radar Waveform */}
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10 w-[78%] h-[78%]"
        >
          {/* Subtle Radar Ring */}
          <circle
            cx="18"
            cy="18"
            r="15"
            stroke="white"
            strokeOpacity="0.2"
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />

          {/* Dynamic Market Pulse Waveform */}
          <path
            d="M5 20.5H10.5L13.5 13L17.5 24L21.5 10L24.5 20.5H31"
            stroke="white"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* High-Velocity Signal Focal Nodes */}
          <circle cx="21.5" cy="10" r="2.2" fill="#FFAB00" />
          <circle cx="17.5" cy="24" r="1.8" fill="#00C7E6" />
          <circle cx="13.5" cy="13" r="1.5" fill="white" />
        </svg>
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="flex items-center gap-1.5 leading-none">
          <span className={`font-extrabold tracking-tight ${dimensions.text} ${textColor}`}>
            Market<span className="text-[#0052CC]">Pulse</span>
          </span>
          <span
            className={`font-bold tracking-wider uppercase rounded-md bg-gradient-to-r from-[#0052CC]/10 to-[#00C7E6]/20 border border-[#0052CC]/30 text-[#0052CC] ${dimensions.badge}`}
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
