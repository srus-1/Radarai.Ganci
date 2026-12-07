-- ============================================================================
-- Migration: 20261208000000_product_catalog.sql
-- Description: Product catalog table for auto-filling order prices and HPP
-- Table: public.products
-- Trigger: handle_updated_at
-- RLS: Enabled with staff full access policy for anon, authenticated
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    specs TEXT NOT NULL DEFAULT '',
    price_per_pcs NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (price_per_pcs >= 0),
    hpp_bahan_baku NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (hpp_bahan_baku >= 0),
    hpp_tinta_sablon NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (hpp_tinta_sablon >= 0),
    hpp_tenaga_kerja NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (hpp_tenaga_kerja >= 0),
    hpp_kemasan NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (hpp_kemasan >= 0),
    hpp_overhead NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (hpp_overhead >= 0),
    total_hpp_per_pcs NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (total_hpp_per_pcs >= 0),
    profit_per_pcs NUMERIC(15, 2) NOT NULL DEFAULT 0,
    margin_pct NUMERIC(10, 2) NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_products_name ON public.products(name);
CREATE INDEX IF NOT EXISTS idx_products_updated_at ON public.products(updated_at DESC);

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
    NEW.updated_at = pg_catalog.timezone('utc'::text, pg_catalog.now());
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_products_updated_at ON public.products;
CREATE TRIGGER trigger_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff full access on products" ON public.products;
CREATE POLICY "Staff full access on products"
    ON public.products
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);
