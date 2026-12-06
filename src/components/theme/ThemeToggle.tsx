'use client';

import React from 'react';
import { Moon, Sun } from '@/components/ui/icons';
import { Tooltip } from '@/components/ui';
import { useTheme } from './ThemeProvider';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const goingLight = theme === 'dark';
  const label = goingLight ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <Tooltip content={label}>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        className={`inline-flex items-center justify-center p-1.5 rounded-[var(--mp-radius)] text-[var(--mp-ink-muted)] hover:text-[var(--mp-ink)] hover:bg-[var(--mp-border-subtle)] transition-colors ${className}`}
      >
        {goingLight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
    </Tooltip>
  );
}

export function PublicThemeCorner() {
  return (
    <div className="fixed top-3 right-3 z-50">
      <ThemeToggle className="border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] shadow-float" />
    </div>
  );
}
