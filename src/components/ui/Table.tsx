'use client';

import React from 'react';
import DynamicTable from '@atlaskit/dynamic-table';
import { ScrollArea } from './ScrollArea';

export type TableCell = {
  key: string | number;
  content: React.ReactNode;
  colSpan?: number;
};

export type TableRow = {
  key: string;
  cells: TableCell[];
  onClick?: (e: React.MouseEvent) => void;
};

export type TableHeadCell = {
  key: string;
  content: React.ReactNode;
  isSortable?: boolean;
  width?: number;
};

export interface DataTableProps {
  head: TableHeadCell[];
  rows: TableRow[];
  isLoading?: boolean;
  emptyView?: React.ReactNode;
  rowsPerPage?: number;
  defaultPage?: number;
  caption?: string;
  highlightedRowIndex?: number | number[];
  className?: string;
  page?: number;
  total?: number;
  onSetPage?: (page: number) => void;
}

export function ListPager({
  page,
  total,
  limit,
  onSetPage,
}: {
  page: number;
  total: number;
  limit: number;
  onSetPage: (page: number) => void;
}) {
  const pageCount = total === 0 ? 0 : Math.ceil(total / limit);
  if (pageCount <= 1) return null;
  const from = Math.min(total, (page - 1) * limit + 1);
  const to = Math.min(total, page * limit);
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-slate-100 px-3 py-2 text-[11px] text-slate-500">
      <span>
        {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onSetPage(page - 1)}
          className="rounded border border-slate-200 bg-white px-2 py-1 font-semibold disabled:opacity-40"
        >
          Previous
        </button>
        <span className="px-1 font-semibold text-slate-700">
          {page} / {pageCount}
        </span>
        <button
          type="button"
          disabled={page >= pageCount}
          onClick={() => onSetPage(page + 1)}
          className="rounded border border-slate-200 bg-white px-2 py-1 font-semibold disabled:opacity-40"
        >
          Next
        </button>
      </div>
      <span />
    </div>
  );
}

/** Reusable Atlaskit dynamic table with horizontal scroll. */
export function DataTable({
  head,
  rows,
  isLoading,
  emptyView = 'No data',
  rowsPerPage,
  defaultPage = 1,
  caption,
  highlightedRowIndex,
  className,
  page,
  total,
  onSetPage,
}: DataTableProps) {
  const serverPaged = typeof total === 'number' && typeof onSetPage === 'function' && typeof page === 'number';
  const currentLimit = rowsPerPage || rows.length || 25;
  return (
    <div className={`w-full min-w-0 max-w-full ${className || ''}`}>
      <ScrollArea className="w-full min-w-0 max-w-full" orientation="horizontal">
        <DynamicTable
          caption={caption}
          head={{ cells: head }}
          rows={rows}
          isLoading={isLoading}
          emptyView={<div className="py-8 text-center text-sm text-slate-500">{emptyView}</div>}
          rowsPerPage={serverPaged ? undefined : rowsPerPage}
          defaultPage={defaultPage}
          highlightedRowIndex={highlightedRowIndex}
          loadingSpinnerSize="large"
        />
      </ScrollArea>
      {serverPaged ? (
        <ListPager page={page} total={total} limit={currentLimit} onSetPage={onSetPage} />
      ) : null}
    </div>
  );
}
