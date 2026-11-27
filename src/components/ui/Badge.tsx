import React from 'react';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'amazon' | 'flipkart';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  size?: 'sm' | 'md';
}

export function Badge({ children, variant = 'neutral', className = '', size = 'md' }: BadgeProps) {
  const sizeStyles = size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs';

  const variantStyles: Record<BadgeVariant, string> = {
    success: 'bg-[#E3FCEF] text-[#006644] font-medium border border-[#ABF5D1]',
    warning: 'bg-[#FFF0B3] text-[#172B4D] font-medium border border-[#FFE380]',
    danger: 'bg-[#FFEBE6] text-[#BF2600] font-medium border border-[#FFBDAD]',
    info: 'bg-[#DEEBFF] text-[#0747A6] font-medium border border-[#B3D4FF]',
    neutral: 'bg-[#EBECF0] text-[#42526E] font-medium border border-[#DFE1E6]',
    amazon: 'bg-[#FFF8E7] text-[#8C4A00] font-medium border border-[#F5D480]',
    flipkart: 'bg-[#EBF3FF] text-[#0047AB] font-medium border border-[#B0D0FF]',
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded uppercase tracking-wider font-semibold ${sizeStyles} ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

