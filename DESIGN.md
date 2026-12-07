# Radarai.Ganci Design System (Soft-Mint Inverted Surface)

## Direction
Soft-Mint Inverted Surface derived directly from `Referensi.jpg`: pure white workspace canvas (`#FFFFFF`) paired with borderless off-white containers (`#F9F9F9`) for the sidebar, KPI cards, and table panels, alternating rounded pill-strip table rows (`#EEEEEE` without horizontal dividers), and a single Fresh Mint accent (`#9FEDAA` with deep forest ink `#0F2E17`) supported by high-contrast semantic pills.

## Typography
- Primary UI typeface: `Plus Jakarta Sans` (weights `400`, `500`, `600`, `700`, `800`).
- Tabular numeric readout typeface: `IBM Plex Mono` (`font-mono-num` / `tabular-nums`).
- Dashboard KPI and recap numbers use elevated font weights (`700`/`800`) to anchor financial scans over medium (`500`) labels.

## Palette & Verified Contrast (WCAG AA / AAA)
- Canvas (`--canvas` / `--bg`): `#FFFFFF` (Dark: `#121413`)
- Soft containers (`--sidebar-bg`, `--surface`): `#F9F9F9` (Dark: `#1A1E1C`)
- Elevated controls & overlays (`--surface-elevated`): `#FFFFFF` (Dark: `#202522`)
- Neutral pills & hover fill (`--surface-muted`): `#EFEFEF` (Dark: `#262C28`)
- Alternating odd table strip (`--surface-row-odd`): `#EEEEEE` (Dark: `#232825`)
- Primary ink (`--text`): `#111111` on `#F9F9F9` (**17.94:1 AAA**)
- Muted ink (`--text-muted`): `#5C5C5E` on `#F9F9F9` (**6.34:1 AA**)
- Fresh Mint accent (`--accent` / `--accent-fg`): `#0F2E17` on `#9FEDAA` (**10.66:1 AAA**)
- Semantic status pills (borderless rounded-full pills):
  - `Lunas` / `Selesai` (Mint): `#0F2E17` on `#9FEDAA` (**10.66:1 AAA**)
  - `Diproses` / `DP` / `Setting desain` / `Proses cetak` (Sky Cyan): `#0B353D` on `#B6EBF2` (**10.15:1 AAA**)
  - `Antrean` / `Finishing` (Lavender): `#1D1440` on `#C4B5FD` (**9.28:1 AAA**)
  - `Siap kirim` (Warm Amber): `#3B2204` on `#FDE68A` (**11.90:1 AAA**)
  - `Belum lunas` (Coral Red): `#3B080B` on `#E57A7D` (**6.05:1 AA**)
- Trend indicators: Up `#15803D` (**4.76:1 AA**), Down `#C23B2B` (**5.04:1 AA**).

## Layout & Adaptive Navigation
- Desktop sidebar defaults to collapsed icon-only rail (`72px`) and expands to `248px` on click.
- Under the `Umum` section, the sidebar exposes a persistent **Kalkulator** button (floating panel preserved across route navigation) and a persistent **Dark Mode** toggle saved in `localStorage`.
- When the sidebar expands, data tables (`Antrean Pesanan`, `Katalog Produk`, `Riwayat & Arsip`, `Capex & Bahan`) hide lower-priority columns so content never spills outside its container; every hidden detail remains accessible via the row expand chevron (`>`) and the row action menu (`Tampilkan semua detail`).
- Mobile (`< 768px`) provides a clean mobile bar + slide-out `#F9F9F9` drawer + compact cards.
