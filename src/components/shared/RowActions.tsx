'use client';

import React from 'react';
import { ChevronDown, ChevronRight, Eye, Trash2 } from 'lucide-react';
import RowMenu, { RowMenuItem } from '@/components/shared/RowMenu';
import { cn } from '@/lib/utils';

export function createToggleDetailMenuItem(
  isExpanded: boolean,
  onToggleExpand: () => void
): RowMenuItem {
  return {
    id: 'toggle-detail',
    label: isExpanded ? 'Tutup semua detail' : 'Tampilkan semua detail',
    icon: <Eye className="w-3.5 h-3.5" aria-hidden="true" />,
    onSelect: onToggleExpand,
  };
}

export interface RowActionsProps {
  itemLabel: string;
  isExpanded: boolean;
  onToggleExpand: () => void;
  menuItems: RowMenuItem[];
  onDelete?: () => void;
  deleteTitle?: string;
}

export default function RowActions({
  itemLabel,
  isExpanded,
  onToggleExpand,
  menuItems,
  onDelete,
  deleteTitle = 'Hapus',
}: RowActionsProps) {
  const hasDetailItem = menuItems.some((item) => item.id === 'toggle-detail');
  const resolvedMenuItems = hasDetailItem
    ? menuItems
    : [createToggleDetailMenuItem(isExpanded, onToggleExpand), ...menuItems];

  return (
    <div className="inline-flex items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={onToggleExpand}
        aria-expanded={isExpanded}
        aria-label={
          isExpanded
            ? `Tutup semua detail ${itemLabel}`
            : `Tampilkan semua detail ${itemLabel}`
        }
        title={isExpanded ? 'Tutup detail' : 'Tampilkan semua detail'}
        className={cn(
          'inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-[var(--text)] hover:brightness-95 transition-[filter]',
          isExpanded && 'bg-[var(--accent)] text-[var(--accent-fg)]'
        )}
      >
        {isExpanded ? (
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        )}
      </button>

      <RowMenu items={resolvedMenuItems} ariaLabel={`Menu aksi untuk ${itemLabel}`} />

      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Hapus ${itemLabel}`}
          title={deleteTitle}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--danger-circle-bg)] text-[var(--danger-circle-fg)] hover:brightness-95 transition-[filter]"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
