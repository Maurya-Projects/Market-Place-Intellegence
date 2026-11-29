'use client';

import React from 'react';
import AkSpinner from '@atlaskit/spinner';

export interface SpinnerProps {
  size?: 'small' | 'medium' | 'large' | 'xlarge' | number;
  label?: string;
}

export function Spinner({ size = 'medium', label = 'Loading' }: SpinnerProps) {
  return <AkSpinner size={size} label={label} />;
}
