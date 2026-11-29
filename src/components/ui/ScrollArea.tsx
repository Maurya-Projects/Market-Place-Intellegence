'use client';

import React from 'react';
import { token } from '@atlaskit/tokens';

export interface ScrollAreaProps {
  children: React.ReactNode;
  className?: string;
  orientation?: 'vertical' | 'horizontal' | 'both';
  maxHeight?: string | number;
}

/** Atlaskit-token scrollbar container. */
export function ScrollArea({
  children,
  className = '',
  orientation = 'both',
  maxHeight,
}: ScrollAreaProps) {
  const overflowX = orientation === 'vertical' ? 'hidden' : 'auto';
  const overflowY = orientation === 'horizontal' ? 'hidden' : 'auto';

  return (
    <div
      className={`ak-scroll ${className}`}
      style={{
        overflowX,
        overflowY,
        maxHeight,
        // Expose token colors for the global .ak-scroll rules in globals.css
        ['--ak-scroll-track' as string]: token('color.background.neutral', '#EBECF0'),
        ['--ak-scroll-thumb' as string]: token('color.border', '#C1C7D0'),
        ['--ak-scroll-thumb-hover' as string]: token('color.border.bold', '#A5ADBA'),
      }}
    >
      {children}
    </div>
  );
}
