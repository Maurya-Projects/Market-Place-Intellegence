'use client';

import React from 'react';
import AkTooltip from '@atlaskit/tooltip';

export type TooltipProps = {
  content?: React.ReactNode;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
  style?: React.CSSProperties;
};

/** Atlaskit tooltip — use this instead of native `title` attributes. */
export function Tooltip({
  content,
  children,
  position = 'bottom',
  className = 'inline-flex max-w-full',
  style,
}: TooltipProps) {
  if (content == null || content === false || content === '') {
    return <>{children}</>;
  }

  return (
    <AkTooltip content={content} position={position} hideTooltipOnClick>
      {(triggerProps) => (
        <span {...triggerProps} className={className} style={style}>
          {children}
        </span>
      )}
    </AkTooltip>
  );
}
