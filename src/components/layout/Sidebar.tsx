'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Copy,
  Database,
  History,
  Menu,
  Moon,
  Package,
  Receipt,
  Sun,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSidebar } from '@/context/SidebarContext';
import { useOrders } from '@/context/OrderContext';
import { useWorkspaceTools } from '@/context/WorkspaceToolsContext';

const MENU_UTAMA = [
  {
    href: '/dashboard',
    label: 'Rekapan & Omzet',
    shortLabel: 'Rekapan',
    icon: BarChart3,
  },
  {
    href: '/products',
    label: 'Katalog Produk',
    shortLabel: 'Produk',
    icon: Package,
  },
  {
    href: '/capex',
    label: 'Capex & Bahan',
    shortLabel: 'Capex',
    icon: Receipt,
  },
] as const;

const MENU_OPERASIONAL = [
  {
    href: '/order',
    label: 'Antrean Pesanan',
    shortLabel: 'Antrean',
    icon: ClipboardList,
  },
  {
    href: '/history',
    label: 'Riwayat & Arsip',
    shortLabel: 'Riwayat',
    icon: History,
  },
] as const;

const MOBILE_NAV_ITEMS = [
  MENU_OPERASIONAL[0],
  MENU_UTAMA[1],
  MENU_UTAMA[0],
  MENU_OPERASIONAL[1],
  MENU_UTAMA[2],
] as const;

function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--accent)] text-[var(--accent-fg)]"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2" />
        <path d="M8 10.5L12 8l4 2.5" />
        <path d="M8 13.5L12 16l4-2.5" />
      </svg>
    </span>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const { isCollapsed, toggleCollapsed, isMobileOpen, openMobile, closeMobile } = useSidebar();
  const { isConfigured, configReason } = useOrders();
  const { isDark, toggleDark, isCalculatorOpen, toggleCalculator } = useWorkspaceTools();
  const [copiedEnv, setCopiedEnv] = useState(false);

  const handleCopyEnv = async () => {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(
        'NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key'
      );
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 2000);
    } catch {
      // Clipboard permission denied or unavailable
    }
  };

  const isRouteActive = (href: string) =>
    pathname === href || (href === '/order' && pathname === '/');

  const desktopWidth = isCollapsed ? 72 : 248;

  const renderNavLink = (
    item: (typeof MOBILE_NAV_ITEMS)[number],
    compact: boolean,
    onNavigate?: () => void
  ) => {
    const active = isRouteActive(item.href);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        prefetch={true}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        aria-label={compact ? item.label : undefined}
        title={compact ? item.label : undefined}
        className={cn(
          'flex items-center h-[42px] rounded-[12px] text-[13.5px] transition-colors duration-150',
          compact ? 'justify-center w-[44px] mx-auto px-0' : 'gap-3 px-3.5 w-full',
          active
            ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-row-odd)] hover:text-[var(--text)] font-medium'
        )}
      >
        <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
        {!compact && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  const renderUtilityButtons = (compact: boolean, onAfterCalc?: () => void) => (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => {
          toggleCalculator();
          onAfterCalc?.();
        }}
        aria-pressed={isCalculatorOpen}
        aria-label={compact ? 'Kalkulator hitung cepat' : undefined}
        title={compact ? 'Kalkulator hitung cepat' : undefined}
        className={cn(
          'flex items-center h-[42px] rounded-[12px] text-[13.5px] transition-colors duration-150',
          compact ? 'justify-center w-[44px] mx-auto px-0' : 'justify-between gap-3 px-3.5 w-full',
          isCalculatorOpen
            ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-row-odd)] hover:text-[var(--text)] font-medium'
        )}
      >
        <span className="inline-flex items-center gap-3 min-w-0">
          <Calculator className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
          {!compact && <span className="truncate">Kalkulator</span>}
        </span>
        {!compact && isCalculatorOpen && (
          <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--accent-fg)]/12">
            Aktif
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={toggleDark}
        aria-pressed={isDark}
        aria-label={compact ? (isDark ? 'Mode Terang' : 'Dark Mode') : undefined}
        title={compact ? (isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Dark Mode') : undefined}
        className={cn(
          'flex items-center h-[42px] rounded-[12px] text-[13.5px] font-medium transition-colors duration-150 text-[var(--text-secondary)] hover:bg-[var(--surface-row-odd)] hover:text-[var(--text)]',
          compact ? 'justify-center w-[44px] mx-auto px-0' : 'justify-between gap-3 px-3.5 w-full'
        )}
      >
        <span className="inline-flex items-center gap-3 min-w-0">
          {isDark ? (
            <Moon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <Sun className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
          )}
          {!compact && <span className="truncate">Dark Mode</span>}
        </span>
        {!compact && (
          <span
            aria-hidden="true"
            className={cn(
              'inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150',
              isDark ? 'bg-[var(--accent)] justify-end' : 'bg-[var(--border-strong)] justify-start'
            )}
          >
            <span
              className={cn(
                'h-4 w-4 rounded-full',
                isDark ? 'bg-[var(--accent-fg)]' : 'bg-[var(--surface-elevated)]'
              )}
            />
          </span>
        )}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop & Tablet Collapsible Sidebar (>= 768px): default 72px icon rail, expands to 248px */}
      <aside
        aria-label="Sidebar navigasi aplikasi"
        data-collapsed={isCollapsed ? 'true' : 'false'}
        style={{ width: `${desktopWidth}px` }}
        className="hidden md:flex flex-col shrink-0 bg-[var(--sidebar-bg)] sticky top-0 h-screen z-30 transition-[width] duration-200 ease-out"
      >
        {/* Top brand + expand/collapse trigger */}
        <div
          className={cn(
            'flex items-center shrink-0 pt-5 pb-4',
            isCollapsed ? 'flex-col gap-3 px-2' : 'justify-between gap-2 px-5'
          )}
        >
          <Link
            href="/order"
            prefetch={true}
            aria-label="Radarai.Ganci, beranda antrean pesanan"
            title="Radarai.Ganci"
            className="inline-flex items-center gap-2.5 min-w-0 rounded-[10px]"
          >
            <BrandMark />
            {!isCollapsed && (
              <span className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text)] truncate">
                Radarai.Ganci
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? 'Buka sidebar lengkap' : 'Tutup sidebar ke mode ikon'}
            title={isCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:brightness-95 transition-[filter,color]"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Navigasi utama"
          className={cn(
            'flex-1 overflow-y-auto py-2',
            isCollapsed ? 'px-2 space-y-4' : 'px-4 space-y-5'
          )}
        >
          <div>
            {!isCollapsed && (
              <div className="px-3 mb-2 text-[11.5px] font-medium text-[var(--text-muted)]">
                Operasional
              </div>
            )}
            <div className="flex flex-col gap-1">
              {MENU_OPERASIONAL.map((item) => renderNavLink(item, isCollapsed))}
            </div>
          </div>

          <div className={cn(isCollapsed && 'pt-2 border-t border-[var(--border)]')}>
            {!isCollapsed && (
              <div className="px-3 mb-2 text-[11.5px] font-medium text-[var(--text-muted)]">
                Menu Utama
              </div>
            )}
            <div className="flex flex-col gap-1">
              {MENU_UTAMA.map((item) => renderNavLink(item, isCollapsed))}
            </div>
          </div>

          <div className={cn(isCollapsed && 'pt-2 border-t border-[var(--border)]')}>
            {!isCollapsed && (
              <div className="px-3 mb-2 text-[11.5px] font-medium text-[var(--text-muted)]">
                Umum
              </div>
            )}
            {renderUtilityButtons(isCollapsed)}
          </div>
        </nav>

        {/* Footer: Supabase standby notice if unconfigured + workshop hours */}
        <div
          className={cn(
            'shrink-0 py-3 space-y-2',
            isCollapsed ? 'px-2 flex flex-col items-center' : 'px-5'
          )}
        >
          {!isConfigured && !isCollapsed && (
            <div className="rounded-[12px] bg-[var(--status-amber-bg)] px-3 py-2 text-[12px] text-[var(--status-amber-ink)]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Database className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Mode lokal
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyEnv()}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-[var(--surface-elevated)] text-[11.5px] font-medium text-[var(--text)] hover:brightness-95"
                >
                  {copiedEnv ? (
                    <Check className="w-3 h-3 text-[var(--status-green-ink)]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3 h-3 text-[var(--text-muted)]" aria-hidden="true" />
                  )}
                  <span>{copiedEnv ? 'Tersalin' : 'Env'}</span>
                </button>
              </div>
              <p className="mt-1 text-[11.5px] leading-snug opacity-90">
                {configReason || 'Supabase belum terhubung.'}
              </p>
            </div>
          )}

          {!isConfigured && isCollapsed && (
            <button
              type="button"
              onClick={() => void handleCopyEnv()}
              title="Mode lokal Supabase, klik untuk salin template .env.local"
              aria-label="Mode lokal Supabase, klik untuk salin contoh env"
              className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--status-amber-bg)] text-[var(--status-amber-ink)]"
            >
              {copiedEnv ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Database className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}

          <p
            className={cn(
              'text-[11.5px] font-mono-num text-[var(--text-muted)] leading-none',
              isCollapsed ? 'text-center' : 'text-left'
            )}
          >
            {isCollapsed ? '08-17' : 'Shift 08:00 - 17:00'}
          </p>
        </div>
      </aside>

      {/* Mobile Top Bar (< 768px): Menu Drawer + Brand + Quick Calculator & Dark Mode */}
      <div className="md:hidden fixed inset-x-0 top-0 z-30 h-14 bg-[var(--sidebar-bg)] border-b border-[var(--border)] px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={openMobile}
            aria-label="Buka menu navigasi"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] text-[var(--text)] hover:bg-[var(--surface-muted)]"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <Link href="/order" className="inline-flex items-center gap-2 min-w-0">
            <BrandMark />
            <span className="text-[15.5px] font-bold tracking-[-0.02em] text-[var(--text)] truncate">
              Radarai.Ganci
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleCalculator}
            aria-pressed={isCalculatorOpen}
            aria-label="Buka atau tutup kalkulator"
            className={cn(
              'touch-target-44 inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors',
              isCalculatorOpen
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'bg-[var(--surface-muted)] text-[var(--text)]'
            )}
          >
            <Calculator className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={toggleDark}
            aria-pressed={isDark}
            aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            className="touch-target-44 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text)]"
          >
            {isDark ? (
              <Moon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Out Drawer */}
      {isMobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi mobile"
        >
          <div
            onClick={closeMobile}
            className="fixed inset-0 bg-[#111111]/45"
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-[272px] max-w-[84vw] flex-col bg-[var(--sidebar-bg)] h-full p-4 popover-shadow">
            <div className="flex items-center justify-between gap-2 pb-4">
              <Link href="/order" onClick={closeMobile} className="inline-flex items-center gap-2.5">
                <BrandMark />
                <span className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text)]">
                  Radarai.Ganci
                </span>
              </Link>
              <button
                type="button"
                onClick={closeMobile}
                aria-label="Tutup menu navigasi"
                className="touch-target-44 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Navigasi drawer" className="flex-1 overflow-y-auto space-y-5 py-1">
              <div>
                <div className="px-3 mb-2 text-[11.5px] font-medium text-[var(--text-muted)]">
                  Operasional
                </div>
                <div className="flex flex-col gap-1">
                  {MENU_OPERASIONAL.map((item) => renderNavLink(item, false, closeMobile))}
                </div>
              </div>
              <div>
                <div className="px-3 mb-2 text-[11.5px] font-medium text-[var(--text-muted)]">
                  Menu Utama
                </div>
                <div className="flex flex-col gap-1">
                  {MENU_UTAMA.map((item) => renderNavLink(item, false, closeMobile))}
                </div>
              </div>
              <div>
                <div className="px-3 mb-2 text-[11.5px] font-medium text-[var(--text-muted)]">
                  Umum
                </div>
                {renderUtilityButtons(false, closeMobile)}
              </div>
            </nav>

            <p className="pt-3 text-[12px] font-mono-num text-[var(--text-muted)]">
              Shift 08:00 - 17:00
            </p>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Tab Bar (< 768px): 58px height, 5 items, >= 44px touch targets */}
      <nav
        aria-label="Navigasi utama mobile"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--sidebar-bg)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-[58px] px-1">
          {MOBILE_NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 min-h-[44px] my-1 mx-0.5 rounded-[12px] text-[11px] font-medium transition-colors duration-150',
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
                <span className="leading-none truncate max-w-full">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
