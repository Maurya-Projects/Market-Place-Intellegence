'use client';

import React from 'react';
import Lozenge from '@atlaskit/lozenge';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'amazon' | 'flipkart';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  size?: 'sm' | 'md';
}

const APPEARANCE: Record<BadgeVariant, 'success' | 'removed' | 'inprogress' | 'new' | 'default' | 'moved'> = {
  success: 'success',
  warning: 'moved',
  danger: 'removed',
  info: 'inprogress',
  neutral: 'default',
  amazon: 'moved',
  flipkart: 'inprogress',
};

/** Reusable status badge backed by Atlaskit Lozenge. */
export function Badge({ children, variant = 'neutral', className = '', size = 'md' }: BadgeProps) {
  return (
    <span className={className}>
      <Lozenge appearance={APPEARANCE[variant]} isBold={size === 'md'}>
        {children}
      </Lozenge>
    </span>
  );
}
