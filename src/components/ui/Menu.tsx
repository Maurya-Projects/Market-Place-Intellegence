'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Reliable dropdown shell (absolute panel).
 * shortcut: @atlaskit/dropdown-menu portal/top-layer needs an initialized feature-flag
 * client here and was not painting; swap back when AppProvider + FG are wired.
 */
export interface MenuProps {
  trigger: (props: {
    isOpen: boolean;
    onClick: (e: React.MouseEvent | React.KeyboardEvent) => void;
  }) => React.ReactElement;
  children: React.ReactNode;
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'auto';
  isOpen?: boolean;
  onOpenChange?: (args: { isOpen: boolean }) => void;
  className?: string;
  menuClassName?: string;
}

export function Menu({
  trigger,
  children,
  placement = 'bottom-end',
  isOpen = false,
  onOpenChange,
  className = '',
  menuClassName = '',
}: MenuProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        onOpenChange?.({ isOpen: false });
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange?.({ isOpen: false });
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onOpenChange]);

  const onClick = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onOpenChange?.({ isOpen: !isOpen });
  };

  const placementClass =
    placement === 'bottom-start'
      ? 'left-0 top-full'
      : placement === 'top-end'
        ? 'right-0 bottom-full mb-1.5'
        : placement === 'top-start'
          ? 'left-0 bottom-full mb-1.5'
          : 'right-0 top-full';

  return (
    <div ref={rootRef} className={`relative inline-flex ${className}`}>
      {trigger({ isOpen, onClick })}
      {isOpen && (
        <div
          role="menu"
          className={`absolute ${placementClass} mt-1.5 z-[1000] min-w-[16rem] bg-white border border-[var(--mp-border)] rounded-[var(--mp-radius-lg)] shadow-float py-1.5 text-[13px] ${menuClassName}`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export const DropdownMenu = Menu;

export function DropdownItem({
  children,
  description,
  elemBefore,
  elemAfter,
  href,
  onClick,
  isDisabled,
}: {
  children: React.ReactNode;
  description?: React.ReactNode;
  elemBefore?: React.ReactNode;
  elemAfter?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  isDisabled?: boolean;
}) {
  const className = `w-full flex items-center gap-2 px-3 py-2 text-left transition-colors ${
    isDisabled
      ? 'text-slate-400 cursor-default'
      : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
  }`;

  const body = (
    <>
      {elemBefore && <span className="shrink-0 text-[#0052CC]">{elemBefore}</span>}
      <span className="flex-1 min-w-0">
        <span className="block font-semibold truncate">{children}</span>
        {description && (
          <span className="block text-[10px] text-slate-400 truncate">{description}</span>
        )}
      </span>
      {elemAfter && <span className="shrink-0">{elemAfter}</span>}
    </>
  );

  if (href && !isDisabled) {
    return (
      <a role="menuitem" href={href} className={className} onClick={onClick}>
        {body}
      </a>
    );
  }

  return (
    <button
      type="button"
      role="menuitem"
      className={className}
      disabled={isDisabled}
      onClick={onClick}
    >
      {body}
    </button>
  );
}

export function DropdownItemGroup({
  title,
  children,
}: {
  title?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="py-1 border-b border-slate-100 last:border-b-0">
      {title && (
        <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {title}
        </div>
      )}
      {children}
    </div>
  );
}

export function DropdownItemCheckbox() {
  return null;
}
