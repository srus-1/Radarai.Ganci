import { CreateProductInput } from '@/types/product';

export interface ProductEconomics {
  pricePerPcs: number;
  hppBahanBaku: number;
  hppTintaSablon: number;
  hppTenagaKerja: number;
  hppKemasan: number;
  hppOverhead: number;
  totalHppPerPcs: number;
  profitPerPcs: number;
  marginPct: number;
}

function sanitizeAmount(value: number | undefined): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100) / 100;
}

/**
 * Automatically calculates per-unit HPP total, net profit per pcs, and margin percentage
 * from the 5 workshop cost components and unit selling price.
 */
export function computeProductEconomics(
  input: Pick<
    CreateProductInput,
    | 'pricePerPcs'
    | 'hppBahanBaku'
    | 'hppTintaSablon'
    | 'hppTenagaKerja'
    | 'hppKemasan'
    | 'hppOverhead'
  >
): ProductEconomics {
  const pricePerPcs = sanitizeAmount(input.pricePerPcs);
  const hppBahanBaku = sanitizeAmount(input.hppBahanBaku);
  const hppTintaSablon = sanitizeAmount(input.hppTintaSablon);
  const hppTenagaKerja = sanitizeAmount(input.hppTenagaKerja);
  const hppKemasan = sanitizeAmount(input.hppKemasan);
  const hppOverhead = sanitizeAmount(input.hppOverhead);

  const totalHppPerPcs =
    hppBahanBaku + hppTintaSablon + hppTenagaKerja + hppKemasan + hppOverhead;
  const profitPerPcs = pricePerPcs - totalHppPerPcs;
  const marginPct =
    pricePerPcs > 0
      ? Math.round(((profitPerPcs / pricePerPcs) * 100) * 10) / 10
      : 0;

  return {
    pricePerPcs,
    hppBahanBaku,
    hppTintaSablon,
    hppTenagaKerja,
    hppKemasan,
    hppOverhead,
    totalHppPerPcs,
    profitPerPcs,
    marginPct,
  };
}

export function getMarginBadgeClass(marginPct: number): string {
  if (marginPct >= 30) {
    return 'bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)]';
  }
  if (marginPct >= 15) {
    return 'bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]';
  }
  return 'bg-[var(--badge-orange-bg)] text-[var(--badge-orange-fg)]';
}
