'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from '@/components/ui/icons';

export type SelectOption = {
  label: string;
  value: string;
};

export type SelectOptionGroup = {
  label: string;
  options: SelectOption[];
};

export interface SelectProps {
  options: SelectOption[] | SelectOptionGroup[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  isDisabled?: boolean;
  isSearchable?: boolean;
  isClearable?: boolean;
  className?: string;
  inputId?: string;
  menuPortal?: boolean;
  spacing?: 'default' | 'compact';
}

function flattenOptions(options: SelectProps['options']): SelectOption[] {
  if (!options.length) return [];
  if ('options' in options[0]) {
    return (options as SelectOptionGroup[]).flatMap((g) => g.options);
  }
  return options as SelectOption[];
}

function isGrouped(options: SelectProps['options']): options is SelectOptionGroup[] {
  return options.length > 0 && 'options' in options[0];
}

/**
 * Reliable select dropdown.
 * shortcut: @atlaskit/select menu portal was not opening in this Next/React 19
 * setup (feature-gate/top-layer); restore Atlaskit Select when AppProvider is wired.
 */
export function Select({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  isDisabled,
  isSearchable = false,
  className = '',
  inputId,
  spacing = 'compact',
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const autoId = useId();
  const id = inputId || autoId;
  const flat = flattenOptions(options);
  const selected = flat.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const filterOpt = (o: SelectOption) => !q || o.label.toLowerCase().includes(q);

  const pad = spacing === 'compact' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm';

  return (
    <div
      ref={rootRef}
      className={`relative ${className || 'inline-block w-fit max-w-[11rem]'}`}
    >
      <button
        id={id}
        type="button"
        disabled={isDisabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !isDisabled && setOpen((v) => !v)}
        className={`w-full inline-flex items-center justify-between gap-1.5 rounded-[var(--mp-radius)] border border-[var(--mp-border)] bg-white ${pad} text-left text-[var(--mp-ink)] hover:border-[var(--mp-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[#4C9AFF]/35 focus:border-[var(--mp-brand)] disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <span className={`truncate ${selected ? 'font-medium' : 'text-[var(--mp-ink-subtle)]'}`}>
          {selected?.label || placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[var(--mp-ink-subtle)] shrink-0" />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute z-[1000] mt-1 left-0 right-0 w-full max-h-60 overflow-auto rounded-[var(--mp-radius)] border border-[var(--mp-border)] bg-white shadow-float py-1"
        >
          {isSearchable && (
            <div className="px-2 pb-1 sticky top-0 bg-white">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search…"
                className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded focus:outline-none focus:border-[#0052CC]"
              />
            </div>
          )}

          {isGrouped(options)
            ? options.map((group) => {
                const visible = group.options.filter(filterOpt);
                if (!visible.length) return null;
                return (
                  <div key={group.label}>
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {group.label}
                    </div>
                    {visible.map((opt) => (
                      <OptionRow
                        key={opt.value}
                        opt={opt}
                        active={opt.value === value}
                        onPick={() => {
                          onChange(opt.value);
                          setOpen(false);
                          setQuery('');
                        }}
                      />
                    ))}
                  </div>
                );
              })
            : flat.filter(filterOpt).map((opt) => (
                <OptionRow
                  key={opt.value}
                  opt={opt}
                  active={opt.value === value}
                  onPick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setQuery('');
                  }}
                />
              ))}
        </div>
      )}
    </div>
  );
}

function OptionRow({
  opt,
  active,
  onPick,
}: {
  opt: SelectOption;
  active: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      onClick={onPick}
      className={`w-full text-left px-2.5 py-1.5 text-xs truncate ${
        active ? 'bg-[#DEEBFF] text-[#0052CC] font-semibold' : 'text-slate-700 hover:bg-slate-50'
      }`}
    >
      {opt.label}
    </button>
  );
}
