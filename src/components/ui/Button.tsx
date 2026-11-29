'use client';

import React from 'react';
import AkButton from '@atlaskit/button/default/button';
import AkLinkButton from '@atlaskit/button/link';

type Appearance = 'default' | 'primary' | 'subtle' | 'warning' | 'danger' | 'discovery';

export interface ButtonProps {
  children: React.ReactNode;
  appearance?: Appearance;
  isDisabled?: boolean;
  isLoading?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  iconBefore?: React.ReactNode;
  iconAfter?: React.ReactNode;
  href?: string;
  shouldFitContainer?: boolean;
}

/** Reusable Atlaskit button. */
export function Button({
  children,
  appearance = 'default',
  isDisabled,
  isLoading,
  type = 'button',
  onClick,
  iconBefore,
  iconAfter,
  href,
  shouldFitContainer,
}: ButtonProps) {
  const shared = {
    appearance,
    isDisabled: isDisabled || isLoading,
    iconBefore: iconBefore ? (() => iconBefore as React.ReactElement) : undefined,
    iconAfter: iconAfter ? (() => iconAfter as React.ReactElement) : undefined,
    shouldFitContainer,
  } as const;

  if (href) {
    return (
      <AkLinkButton {...shared} href={href}>
        {isLoading ? 'Loading…' : children}
      </AkLinkButton>
    );
  }

  return (
    <AkButton {...shared} type={type} onClick={onClick}>
      {isLoading ? 'Loading…' : children}
    </AkButton>
  );
}
