export interface ProductTemplate {
  id: string;
  name: string;
  specs: string;
  pricePerPcs: number;
  hppBahanBaku: number;
  hppTintaSablon: number;
  hppTenagaKerja: number;
  hppKemasan: number;
  hppOverhead: number;
  totalHppPerPcs: number;
  profitPerPcs: number;
  marginPct: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductInput {
  name: string;
  specs?: string;
  pricePerPcs: number;
  hppBahanBaku: number;
  hppTintaSablon: number;
  hppTenagaKerja: number;
  hppKemasan: number;
  hppOverhead: number;
  notes?: string;
}

export type UpdateProductInput = Partial<CreateProductInput>;

export type ProductStorageMode = 'supabase' | 'local';
