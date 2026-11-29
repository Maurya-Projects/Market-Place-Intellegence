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
}: DataTableProps) {
  return (
    <ScrollArea className={`w-full min-w-0 max-w-full ${className || ''}`} orientation="horizontal">
      <DynamicTable
        caption={caption}
        head={{ cells: head }}
        rows={rows}
        isLoading={isLoading}
        emptyView={<div className="py-8 text-center text-sm text-slate-500">{emptyView}</div>}
        rowsPerPage={rowsPerPage}
        defaultPage={defaultPage}
        highlightedRowIndex={highlightedRowIndex}
        loadingSpinnerSize="large"
      />
    </ScrollArea>
  );
}
