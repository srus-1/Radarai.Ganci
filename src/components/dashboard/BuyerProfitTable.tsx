'use client';

import React, { useId, useMemo, useState } from 'react';
import { MessageCircle, Search, X } from 'lucide-react';
import { BuyerSummary } from '@/types/order';
import {
  buildWhatsAppUrl,
  cn,
  formatPercent,
  formatRp,
  formatUnitQty,
} from '@/lib/utils';

export interface BuyerProfitTableProps {
  buyers: BuyerSummary[];
}

export default function BuyerProfitTable({ buyers }: BuyerProfitTableProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showAll, setShowAll] = useState<boolean>(false);
  const headingId = useId();
  const searchId = useId();

  const filteredBuyers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return buyers;
    return buyers.filter(
      (b) =>
        b.buyerName.toLowerCase().includes(q) ||
        b.buyerPhone.toLowerCase().includes(q)
    );
  }, [buyers, searchTerm]);

  const isFiltering = searchTerm.trim().length > 0;
  const visibleBuyers =
    isFiltering || showAll ? filteredBuyers : filteredBuyers.slice(0, 5);
  const canToggleMore = !isFiltering && filteredBuyers.length > 5;

  const maxProfit = useMemo(
    () => Math.max(...buyers.map((b) => Math.max(0, b.totalProfit)), 1),
    [buyers]
  );

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-[20px] bg-[var(--surface)] p-5 sm:p-6 overflow-hidden"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-4">
        <div className="flex items-center gap-2 min-w-0">
          <h2 id={headingId} className="text-[16px] font-semibold text-[var(--text)]">
            Pelanggan Terbaik
          </h2>
          <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-[var(--accent)] px-2 text-[11px] font-bold font-mono-num text-[var(--accent-fg)]">
            {buyers.length}
          </span>
        </div>

        <search className="relative w-full sm:w-56">
          <label htmlFor={searchId} className="visually-hidden">
            Cari pelanggan terbaik
          </label>
          <Search
            className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari pelanggan"
            className="h-9 w-full rounded-full bg-[var(--surface-muted)] pl-8 pr-8 text-[13px] text-[var(--text)] placeholder:text-[var(--text-muted)] border border-transparent focus:border-[var(--border-strong)] focus:bg-[var(--surface-elevated)] transition-colors"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Hapus pencarian pelanggan"
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </search>
      </div>

      {filteredBuyers.length === 0 ? (
        <div className="rounded-[14px] bg-[var(--surface-elevated)] px-5 py-8 text-center">
          <p className="text-[13px] text-[var(--text-muted)]">
            {searchTerm.trim()
              ? 'Tidak ada pelanggan yang cocok dengan pencarian.'
              : 'Belum ada data pelanggan pada periode ini.'}
          </p>
          {searchTerm.trim() && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="mt-2 inline-flex min-h-[34px] items-center rounded-full bg-[var(--surface-muted)] px-4 text-[12px] font-semibold text-[var(--text)] hover:brightness-95"
            >
              Reset pencarian
            </button>
          )}
        </div>
      ) : (
        <>
          <ul className="space-y-1.5">
            {visibleBuyers.map((buyer, idx) => {
              const rank = buyer.rank ?? idx + 1;
              const waUrl = buildWhatsAppUrl(buyer.buyerPhone);
              const barWidthPct =
                maxProfit > 0
                  ? Math.max(
                      buyer.totalProfit > 0 ? 4 : 0,
                      Math.min(100, Math.round((Math.max(0, buyer.totalProfit) / maxProfit) * 100))
                    )
                  : 0;

              return (
                <li
                  key={`${buyer.buyerName}-${rank}`}
                  className={cn(
                    'rounded-[12px] px-4 py-3 transition-colors',
                    idx % 2 === 0
                      ? 'bg-[var(--surface-row-odd)]'
                      : 'bg-transparent hover:bg-[var(--surface-muted)]/60'
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 text-[12.5px] font-bold font-mono-num text-[var(--text-muted)] shrink-0">
                        {rank}.
                      </span>
                      <span
                        className="font-semibold text-[13.5px] text-[var(--text)] truncate"
                        title={buyer.buyerName}
                      >
                        {buyer.buyerName}
                      </span>
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={buyer.buyerPhone}
                          aria-label={`Hubungi ${buyer.buyerName} via WhatsApp`}
                          className="touch-target-44 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--status-green-bg)] text-[var(--status-green-ink)] hover:brightness-95 transition-[filter]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                      <span className="text-[12px] font-bold font-mono-num text-[var(--text-muted)] shrink-0">
                        {buyer.totalOrders}x · {formatUnitQty(buyer.totalPcs, 'pcs')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-3 text-[12.5px] font-mono-num ml-auto">
                      <span className="text-[var(--text-muted)]">
                        Omzet <strong className="font-bold text-[var(--text)]">{formatRp(buyer.totalOmzet)}</strong>
                      </span>
                      <span className="text-[var(--text-muted)]">
                        Margin <strong className="font-bold text-[var(--text)]">{formatPercent(buyer.marginPct)}</strong>
                      </span>
                      <span className="text-[13.5px] font-extrabold text-[var(--status-green-ink)]">
                        Laba {formatRp(buyer.totalProfit)}
                      </span>
                    </div>
                  </div>

                  {/* Thin proportional profit share bar */}
                  <div
                    aria-hidden="true"
                    className="mt-2 ml-7 h-1.5 rounded-full bg-[var(--surface-elevated)] overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${barWidthPct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          {canToggleMore && (
            <div className="pt-4 text-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex min-h-[36px] items-center justify-center rounded-full bg-[var(--surface-muted)] px-4 text-[12px] font-semibold text-[var(--text)] hover:brightness-95 transition-[filter]"
              >
                {showAll
                  ? 'Tampilkan 5 teratas'
                  : `Lihat semua (${filteredBuyers.length} pelanggan)`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
