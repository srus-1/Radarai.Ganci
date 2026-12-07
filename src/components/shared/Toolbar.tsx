'use client';

import React, { useEffect, useId, useRef } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToolbarTabTone = 'mint' | 'lavender' | 'cyan' | 'coral' | 'neutral';

export interface ToolbarTab {
  id: string;
  label: string;
  count?: number;
  tone?: ToolbarTabTone;
}

const TAB_PILL_TONES: Record<ToolbarTabTone, string> = {
  mint: 'bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)]',
  lavender: 'bg-[var(--badge-purple-bg)] text-[var(--badge-purple-fg)]',
  cyan: 'bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]',
  coral: 'bg-[var(--badge-orange-bg)] text-[var(--badge-orange-fg)]',
  neutral: 'bg-[var(--surface-muted)] text-[var(--text)]',
};

const DEFAULT_TAB_TONES: ToolbarTabTone[] = ['mint', 'lavender', 'cyan', 'coral'];

export interface ToolbarProps {
  tabs?: ToolbarTab[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  tabListLabel?: string;
  collapseTabsOnMobile?: boolean;
  filterChips?: React.ReactNode;
  activeFilterRow?: React.ReactNode;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  searchLabel?: string;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  enableShortcut?: boolean;
  rightSlot?: React.ReactNode;
  bulkSlot?: React.ReactNode;
  isBulkActive?: boolean;
  embeddedInCard?: boolean;
  className?: string;
}

export default function Toolbar({
  tabs,
  activeTab,
  onTabChange,
  tabListLabel = 'Filter daftar',
  collapseTabsOnMobile = false,
  filterChips,
  activeFilterRow,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Cari',
  searchLabel = 'Cari data',
  searchInputRef,
  enableShortcut = true,
  rightSlot,
  bulkSlot,
  isBulkActive = false,
  embeddedInCard = false,
  className,
}: ToolbarProps) {
  const searchId = useId();
  const mobileSelectId = useId();
  const internalSearchRef = useRef<HTMLInputElement>(null);
  const resolvedSearchRef = searchInputRef ?? internalSearchRef;
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Working Ctrl+K / Cmd+K shortcut to focus page search cleanly
  useEffect(() => {
    if (!enableShortcut || !onSearchChange) return;
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        resolvedSearchRef.current?.focus();
        resolvedSearchRef.current?.select();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [enableShortcut, onSearchChange, resolvedSearchRef]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!tabs || tabs.length === 0 || !onTabChange) return;
    const currentIdx = Math.max(
      0,
      tabs.findIndex((t) => t.id === activeTab)
    );
    let nextIdx = -1;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextIdx = (currentIdx + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextIdx = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIdx = tabs.length - 1;
    }
    if (nextIdx >= 0) {
      onTabChange(tabs[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  if (isBulkActive && bulkSlot) {
    return (
      <div
        role="region"
        aria-label="Aksi pilihan massal"
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 min-h-[54px] px-4 sm:px-5 py-3',
          embeddedInCard
            ? 'rounded-[14px] mb-4 bg-[var(--accent-tint)]'
            : 'rounded-[16px] bg-[var(--accent-tint)] mb-4',
          className
        )}
      >
        {bulkSlot}
      </div>
    );
  }

  const hasTabs = Boolean(tabs && tabs.length > 0 && onTabChange);
  const hasLeftControls = hasTabs || Boolean(filterChips);
  const hasRightControls = Boolean(onSearchChange || rightSlot);

  return (
    <div className={cn('mb-4', className)}>
      <div
        className={cn(
          'flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-3 min-w-0',
          embeddedInCard ? 'pb-1' : 'min-h-[44px]'
        )}
      >
        {/* Left: Mobile-native selector / horizontally scrollable tabs, Desktop underlined tabs */}
        {hasLeftControls && (
          <div className="flex flex-wrap items-center gap-2 min-w-0 w-full md:w-auto max-w-full">
            {hasTabs && tabs && onTabChange && (
              <>
                {collapseTabsOnMobile && (
                  <div className="md:hidden flex items-center gap-2 w-full min-w-0">
                    <label
                      htmlFor={mobileSelectId}
                      className="text-[12.5px] font-medium text-[var(--text-muted)] shrink-0"
                    >
                      Tahap
                    </label>
                    <div className="relative flex-1 min-w-0">
                      <select
                        id={mobileSelectId}
                        aria-label={tabListLabel}
                        value={activeTab}
                        onChange={(e) => onTabChange(e.target.value)}
                        className="appearance-none h-10 w-full rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] pl-3 pr-9 text-[13px] font-medium text-[var(--text)]"
                      >
                        {tabs.map((tab) => (
                          <option key={tab.id} value={tab.id}>
                            {tab.label}
                            {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="w-4 h-4 text-[var(--text-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                )}

                <div
                  role="tablist"
                  aria-label={tabListLabel}
                  onKeyDown={handleTabKeyDown}
                  className={cn(
                    'items-center gap-4 sm:gap-5 border-b border-[var(--border)] min-w-0 max-w-full',
                    collapseTabsOnMobile
                      ? 'hidden md:inline-flex'
                      : 'inline-flex w-full md:w-auto overflow-x-auto'
                  )}
                >
                  {tabs.map((tab, idx) => {
                    const selected = activeTab === tab.id;
                    const pillTone = tab.tone ?? DEFAULT_TAB_TONES[idx] ?? 'neutral';
                    return (
                      <button
                        key={tab.id}
                        ref={(el) => {
                          tabRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        tabIndex={selected ? 0 : -1}
                        aria-selected={selected}
                        onClick={() => onTabChange(tab.id)}
                        className={cn(
                          'inline-flex shrink-0 items-center gap-2 min-h-[42px] md:min-h-0 pb-2.5 md:pb-3 -mb-px border-b-2 text-[13px] whitespace-nowrap transition-colors duration-150',
                          selected
                            ? 'border-[var(--text)] text-[var(--text)] font-semibold'
                            : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)] font-medium'
                        )}
                      >
                        <span>{tab.label}</span>
                        {typeof tab.count === 'number' && (
                          <span
                            className={cn(
                              'inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-2 text-[11px] font-bold tabular-nums',
                              TAB_PILL_TONES[pillTone]
                            )}
                          >
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {filterChips}
          </div>
        )}

        {/* Right: Full-width mobile search + filter row, natural-width desktop right cluster */}
        {hasRightControls && (
          <div className="flex items-center gap-2 w-full md:w-auto md:justify-end min-w-0 pb-0.5">
            {onSearchChange && (
              <search className="relative flex-1 min-w-0 md:flex-initial md:w-[220px] lg:w-[250px]">
                <label htmlFor={searchId} className="visually-hidden">
                  {searchLabel}
                </label>
                <Search
                  className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={resolvedSearchRef}
                  id={searchId}
                  type="search"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={searchValue ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-10 md:h-9 w-full rounded-full bg-[var(--surface-muted)] pl-9 pr-9 sm:pr-14 text-[13px] text-[var(--text)] placeholder:text-[var(--text-muted)] border border-transparent focus:border-[var(--border-strong)] focus:bg-[var(--surface-elevated)] transition-colors"
                />
                {searchValue ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Bersihkan pencarian"
                    className="touch-target-44 absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-row-odd)] hover:text-[var(--text)]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  enableShortcut && (
                    <span
                      aria-hidden="true"
                      className="hidden sm:inline-flex items-center gap-0.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-semibold text-[var(--text-muted)] pointer-events-none"
                    >
                      <kbd className="inline-flex h-5 items-center justify-center rounded-[5px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-1 font-sans text-[10px]">
                        ⌘K
                      </kbd>
                    </span>
                  )
                )}
              </search>
            )}

            {rightSlot && <div className="shrink-0">{rightSlot}</div>}
          </div>
        )}
      </div>

      {/* Active Filter Chips / Carry-over info row */}
      {activeFilterRow && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--border)] px-3.5 py-2">
          {activeFilterRow}
        </div>
      )}
    </div>
  );
}
