import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { computeProductEconomics, getMarginBadgeClass } from '@/lib/productUtils';
import { productService } from '@/lib/productService';
import {
  INITIAL_CALCULATOR_STATE,
  applyPercentCalculator,
  backspaceCalculator,
  chooseOperator,
  clearCalculator,
  evaluateCalculator,
  formatCalculatorDisplay,
  inputDecimal,
  inputDigit,
  loadCalculatorValue,
  toggleSignCalculator,
} from '@/lib/calculator';
import {
  isOrderCarryOverForMonth,
  matchesOrderPeriodWithCarryOver,
} from '@/lib/orderFilters';
import { getPaginationWindow } from '@/components/shared/TablePagination';
import {
  escapeCSVField,
  exportOrdersToExcel,
  sanitizeSpreadsheetText,
} from '@/lib/csvExport';
import { parseNumericTextInput } from '@/lib/utils';

describe('Product Catalog Economics & Service CRUD', () => {
  test('computeProductEconomics calculates HPP total, net profit, and margin automatically', () => {
    const res = computeProductEconomics({
      pricePerPcs: 6500,
      hppBahanBaku: 1800,
      hppTintaSablon: 600,
      hppTenagaKerja: 900,
      hppKemasan: 250,
      hppOverhead: 250,
    });

    assert.equal(res.totalHppPerPcs, 3800);
    assert.equal(res.profitPerPcs, 2700);
    assert.equal(res.marginPct, 41.5);
  });

  test('computeProductEconomics sanitizes negative or zero prices safely', () => {
    const res = computeProductEconomics({
      pricePerPcs: 0,
      hppBahanBaku: -500,
      hppTintaSablon: 200,
      hppTenagaKerja: 0,
      hppKemasan: 0,
      hppOverhead: 0,
    });
    assert.equal(res.hppBahanBaku, 0);
    assert.equal(res.totalHppPerPcs, 200);
    assert.equal(res.profitPerPcs, -200);
    assert.equal(res.marginPct, 0);
  });

  test('productService supports create, list, update, and delete cleanly in fallback mode', async () => {
    const created = await productService.createProduct({
      name: 'Ganci Akrilik Uji',
      specs: 'Akrilik 3mm, ring putar',
      pricePerPcs: 6000,
      hppBahanBaku: 1500,
      hppTintaSablon: 500,
      hppTenagaKerja: 700,
      hppKemasan: 200,
      hppOverhead: 100,
    });

    assert.ok(created.data.id);
    assert.equal(created.data.totalHppPerPcs, 3000);
    assert.equal(created.data.profitPerPcs, 3000);
    assert.equal(created.data.marginPct, 50);

    const updated = await productService.updateProduct(created.data.id, {
      pricePerPcs: 7500,
    });
    assert.ok(updated.data);
    assert.equal(updated.data?.profitPerPcs, 4500);
    assert.equal(updated.data?.marginPct, 60);

    const deleted = await productService.deleteProduct(created.data.id);
    assert.equal(deleted, true);

    await assert.rejects(
      () =>
        productService.createProduct({
          name: '   ',
          specs: '',
          pricePerPcs: 5000,
          hppBahanBaku: 1000,
          hppTintaSablon: 0,
          hppTenagaKerja: 0,
          hppKemasan: 0,
          hppOverhead: 0,
        }),
      /Nama produk wajib diisi/
    );
  });

  test('productService sanitizes malformed localStorage entries and clears cache when storage is empty', async () => {
    const store = new Map<string, string>();
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
    };
    try {
      store.set(
        'radarai_product_catalog_v1',
        JSON.stringify([
          null,
          { id: '', name: 'No ID' },
          { id: 'bad-no-name', name: '   ' },
          {
            id: 'ok-1',
            name: 'Ganci Valid',
            specs: '  3mm ',
            pricePerPcs: 5000,
            hppBahanBaku: 1500,
            hppTintaSablon: -200,
          },
        ])
      );
      const res = await productService.getProducts();
      assert.equal(res.products.length, 1);
      assert.equal(res.products[0].id, 'ok-1');
      assert.equal(res.products[0].specs, '3mm');
      assert.equal(res.products[0].hppTintaSablon, 0);
      assert.equal(res.products[0].profitPerPcs, 3500);

      store.delete('radarai_product_catalog_v1');
      const cleared = await productService.getProducts();
      assert.equal(cleared.products.length, 0);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
    }
  });

  test('getMarginBadgeClass maps margin thresholds accurately', () => {
    assert.ok(getMarginBadgeClass(45).includes('--badge-green-bg'));
    assert.ok(getMarginBadgeClass(30).includes('--badge-green-bg'));
    assert.ok(getMarginBadgeClass(29.9).includes('--badge-blue-bg'));
    assert.ok(getMarginBadgeClass(15).includes('--badge-blue-bg'));
    assert.ok(getMarginBadgeClass(14.9).includes('--badge-orange-bg'));
    assert.ok(getMarginBadgeClass(-10).includes('--badge-orange-bg'));
  });

  test('parseNumericTextInput strips non-digits and leading zeros safely', () => {
    assert.deepEqual(parseNumericTextInput('0012500'), { cleaned: '12500', value: 12500 });
    assert.deepEqual(parseNumericTextInput('Rp 6.500'), { cleaned: '6500', value: 6500 });
    assert.deepEqual(parseNumericTextInput('000'), { cleaned: '', value: 0 });
    assert.deepEqual(parseNumericTextInput('abc'), { cleaned: '', value: 0 });
  });
});

describe('General Workshop Calculator Engine', () => {
  test('computes chained arithmetic operations and records session history', () => {
    let s = INITIAL_CALCULATOR_STATE;
    s = inputDigit(s, '2');
    s = inputDigit(s, '5');
    s = inputDigit(s, '0');
    s = chooseOperator(s, '*');
    s = inputDigit(s, '6');
    s = inputDigit(s, '5');
    s = inputDigit(s, '0');
    s = inputDigit(s, '0');
    s = evaluateCalculator(s);

    assert.equal(s.display, '1625000');
    assert.equal(formatCalculatorDisplay(s.display), '1.625.000');
    assert.equal(s.history.length, 1);
  });

  test('handles decimals, percent, sign toggle, backspace, and division by zero safely', () => {
    let s = INITIAL_CALCULATOR_STATE;
    s = inputDigit(s, '5');
    s = inputDigit(s, '0');
    s = inputDigit(s, '0');
    s = chooseOperator(s, '+');
    s = inputDigit(s, '1');
    s = inputDigit(s, '0');
    s = applyPercentCalculator(s); // 10% of 500 = 50
    s = evaluateCalculator(s);
    assert.equal(s.display, '550');

    s = toggleSignCalculator(s);
    assert.equal(s.display, '-550');
    s = clearCalculator(s);

    s = inputDigit(s, '1');
    s = inputDigit(s, '2');
    s = inputDecimal(s);
    s = inputDigit(s, '5');
    assert.equal(formatCalculatorDisplay(s.display), '12,5');
    s = backspaceCalculator(s);
    assert.equal(s.display, '12.');

    let errState = chooseOperator(inputDigit(INITIAL_CALCULATOR_STATE, '8'), '/');
    errState = inputDigit(errState, '0');
    errState = evaluateCalculator(errState);
    assert.equal(errState.error, 'Tidak bisa dibagi 0');
  });

  test('preserves exact precision above Rp 900.719 and handles overflow & scientific notation safely', () => {
    let s = loadCalculatorValue(INITIAL_CALCULATOR_STATE, '1500000');
    s = chooseOperator(s, '+');
    s = loadCalculatorValue(s, '250000');
    s = evaluateCalculator(s);
    assert.equal(s.display, '1750000');
    assert.equal(formatCalculatorDisplay(s.display), '1.750.000');

    let big = loadCalculatorValue(INITIAL_CALCULATOR_STATE, '5000000');
    big = chooseOperator(big, '*');
    big = loadCalculatorValue(big, '3');
    big = evaluateCalculator(big);
    assert.equal(big.display, '15000000');

    let overflow = loadCalculatorValue(INITIAL_CALCULATOR_STATE, '1e308');
    overflow = chooseOperator(overflow, '*');
    overflow = loadCalculatorValue(overflow, '10');
    overflow = evaluateCalculator(overflow);
    assert.equal(overflow.error, 'Angka terlalu besar');

    // Scientific notation formatting & digit replacement recovery
    assert.equal(formatCalculatorDisplay('1e-7'), '1e-7');
    assert.equal(formatCalculatorDisplay('1.5e+21'), '1,5e+21');
    const sciState = { ...INITIAL_CALCULATOR_STATE, display: '1e-7', waitingForOperand: false };
    assert.equal(inputDigit(sciState, '5').display, '5');
    assert.equal(inputDecimal(sciState).display, '0.');
    assert.equal(backspaceCalculator(sciState).display, '0');

    // Fresh digit after '=' clears stale expression, and '-0' never yields '-05'
    let done = evaluateCalculator(inputDigit(chooseOperator(inputDigit(INITIAL_CALCULATOR_STATE, '4'), '+'), '2'));
    assert.ok(done.expression.endsWith('='));
    done = inputDigit(done, '9');
    assert.equal(done.display, '9');
    assert.equal(done.expression, '');

    const negZeroState = { ...INITIAL_CALCULATOR_STATE, display: '-0', waitingForOperand: false };
    assert.equal(inputDigit(negZeroState, '5').display, '-5');
  });
});

describe('Monthly Antrean Filter with Carry-Over', () => {
  const currentMonth = '2026-12';

  test('includes current month orders and unresolved prior-month carry-over orders', () => {
    const decSettled = {
      orderDate: '2026-12-03',
      processStatus: 'SELESAI' as const,
      paymentStatus: 'LUNAS' as const,
    };
    const decActiveUnpaid = {
      orderDate: '2026-12-05',
      processStatus: 'ANTREAN' as const,
      paymentStatus: 'BELUM_LUNAS' as const,
    };
    const novOpenProduction = {
      orderDate: '2026-11-28',
      processStatus: 'PROSES_CETAK' as const,
      paymentStatus: 'LUNAS' as const,
    };
    const novUnpaidDone = {
      orderDate: '2026-11-25',
      processStatus: 'SELESAI' as const,
      paymentStatus: 'BELUM_LUNAS' as const,
    };
    const novSettled = {
      orderDate: '2026-11-20',
      processStatus: 'SELESAI' as const,
      paymentStatus: 'LUNAS' as const,
    };

    assert.equal(matchesOrderPeriodWithCarryOver(decSettled, currentMonth, currentMonth), true);
    assert.equal(isOrderCarryOverForMonth(decSettled, currentMonth, currentMonth), false);
    assert.equal(matchesOrderPeriodWithCarryOver(decActiveUnpaid, currentMonth, currentMonth), true);
    assert.equal(isOrderCarryOverForMonth(decActiveUnpaid, currentMonth, currentMonth), false);

    assert.equal(matchesOrderPeriodWithCarryOver(novOpenProduction, currentMonth, currentMonth), true);
    assert.equal(isOrderCarryOverForMonth(novOpenProduction, currentMonth, currentMonth), true);

    assert.equal(matchesOrderPeriodWithCarryOver(novUnpaidDone, currentMonth, currentMonth), true);
    assert.equal(isOrderCarryOverForMonth(novUnpaidDone, currentMonth, currentMonth), true);

    assert.equal(matchesOrderPeriodWithCarryOver(novSettled, currentMonth, currentMonth), false);
    assert.equal(isOrderCarryOverForMonth(novSettled, currentMonth, currentMonth), false);
  });

  test('scopes strictly when viewing a past month and shows all when ALL is selected', () => {
    const octOpen = {
      orderDate: '2026-10-28',
      processStatus: 'ANTREAN' as const,
      paymentStatus: 'BELUM_LUNAS' as const,
    };
    const novSettled = {
      orderDate: '2026-11-12',
      processStatus: 'SELESAI' as const,
      paymentStatus: 'LUNAS' as const,
    };

    // Viewing past month 2026-11 does not pull in 2026-10 carry-over
    assert.equal(matchesOrderPeriodWithCarryOver(octOpen, '2026-11', currentMonth), false);
    assert.equal(matchesOrderPeriodWithCarryOver(novSettled, '2026-11', currentMonth), true);

    // Viewing ALL includes everything
    assert.equal(matchesOrderPeriodWithCarryOver(octOpen, 'ALL', currentMonth), true);
    assert.equal(matchesOrderPeriodWithCarryOver(novSettled, 'ALL', currentMonth), true);
  });
});

describe('Order Form Defaults & Unslop/Antislop Hygiene Checks', () => {
  test('OrderFormModal defaults new orders to BELUM_LUNAS and connects to ProductContext', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/order/OrderFormModal.tsx'),
      'utf8'
    );
    assert.ok(src.includes("editingOrder?.paymentStatus ?? 'BELUM_LUNAS'"));
    assert.ok(src.includes('useProducts'));
    assert.ok(src.includes('applyProductTemplate'));
  });

  test('DESIGN.md exists and active UI files are free of banned em dashes and blue glow slop', () => {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'DESIGN.md')));

    const files = [
      'src/app/layout.tsx',
      'src/app/globals.css',
      'src/app/order/page.tsx',
      'src/app/products/page.tsx',
      'src/app/dashboard/page.tsx',
      'src/app/history/page.tsx',
      'src/app/capex/page.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/shared/StatusChip.tsx',
      'src/components/shared/DataTable.tsx',
      'src/components/shared/Toolbar.tsx',
      'src/components/order/OrdersDataView.tsx',
      'src/components/dashboard/MonthlyProfitChart.tsx',
    ];

    for (const rel of files) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      assert.ok(!content.includes('accent-shadow'), `${rel} still uses accent-shadow glow`);
      assert.ok(!content.includes('transition-all'), `${rel} still uses transition-all`);
      assert.ok(!content.includes('#5645d4'), `${rel} still uses hardcoded purple #5645d4`);
      assert.ok(!content.includes('Sparkles'), `${rel} still uses generic Sparkles icon`);
    }
  });

  test('Sidebar defaults collapsed, calculator is persistent in root layout, tables adapt, and dashboard numbers are bold', () => {
    const sidebarCtx = fs.readFileSync(
      path.resolve(process.cwd(), 'src/context/SidebarContext.tsx'),
      'utf8'
    );
    assert.ok(sidebarCtx.includes('useState<boolean>(true)'));

    const layoutSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/layout.tsx'), 'utf8');
    assert.ok(layoutSrc.includes("title: 'Radarai.Ganci'"));
    assert.ok(layoutSrc.includes('FloatingCalculator'));
    assert.ok(layoutSrc.includes('WorkspaceToolsProvider'));
    assert.ok(layoutSrc.includes('Plus_Jakarta_Sans'));

    const sidebarSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/layout/Sidebar.tsx'),
      'utf8'
    );
    assert.ok(sidebarSrc.includes('/radarai-logo.png'));
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'public/radarai-logo.png')));
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/app/icon.png')));
    assert.ok(sidebarSrc.includes('Umum'));
    assert.ok(sidebarSrc.includes('Kalkulator'));
    assert.ok(sidebarSrc.includes('Dark Mode'));

    const dataTableSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/shared/DataTable.tsx'),
      'utf8'
    );
    assert.ok(dataTableSrc.includes("col.priority !== 'secondary'"));

    const dashboardSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/dashboard/page.tsx'),
      'utf8'
    );
    assert.ok(dashboardSrc.includes('boldNumbers'));

    const productsSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/products/page.tsx'),
      'utf8'
    );
    assert.ok(!productsSrc.includes('<WorkshopCalculator'));
  });

  test('Mobile layout fixes: 2x2 KpiStrip, non-overlapping Toolbar, TablePagination windowing, and security hardening', () => {
    assert.deepEqual(getPaginationWindow(1, 1), [1]);
    assert.deepEqual(getPaginationWindow(3, 5), [1, 2, 3, 4, 5]);
    assert.deepEqual(getPaginationWindow(1, 12), [1, 2, 'ellipsis', 12]);
    assert.deepEqual(getPaginationWindow(6, 12), [1, 'ellipsis', 5, 6, 7, 'ellipsis', 12]);
    assert.deepEqual(getPaginationWindow(12, 12), [1, 'ellipsis', 11, 12]);

    // Spreadsheet formula injection hardening
    assert.equal(sanitizeSpreadsheetText('=CMD|\' /C calc\'!A0'), "'=CMD|' /C calc'!A0");
    assert.equal(sanitizeSpreadsheetText('+1+1'), "'+1+1");
    assert.equal(sanitizeSpreadsheetText('@SUM(A1:A2)'), "'@SUM(A1:A2)");
    assert.equal(sanitizeSpreadsheetText('-cmd|foo'), "'-cmd|foo");
    assert.equal(sanitizeSpreadsheetText('-'), '-');
    assert.equal(sanitizeSpreadsheetText('-42.5'), '-42.5');
    assert.equal(escapeCSVField('=HYPERLINK("http://evil")'), `"'=HYPERLINK(""http://evil"")"`);

    const excelHtml = exportOrdersToExcel([
      {
        id: 'sec-1',
        orderNumber: 'ORD-SEC-1',
        orderDate: '2026-12-01',
        buyerName: "=1+1'<b>",
        buyerPhone: '081234567890',
        productName: 'Ganci',
        specs: '3mm',
        qty: 10,
        pricePerPcs: 5000,
        omzet: 50000,
        hppBreakdown: {
          bahanBaku: 1000,
          tintaSablon: 200,
          tenagaKerja: 300,
          kemasan: 100,
          overhead: 100,
          totalHppPerPcs: 1700,
          totalHpp: 17000,
        },
        profit: 33000,
        marginPct: 66,
        paymentStatus: 'BELUM_LUNAS',
        dpAmount: 0,
        remainingPayment: 50000,
        processStatus: 'ANTREAN',
        queueOrder: 1,
        designFiles: [],
        notes: '+2+3',
        createdAt: '2026-12-01T08:00:00.000Z',
        updatedAt: '2026-12-01T08:00:00.000Z',
      },
    ]);
    assert.ok(excelHtml.includes('&#39;=1+1&#39;&lt;b&gt;'));
    assert.ok(excelHtml.includes('&#39;+2+3'));
    assert.ok(excelHtml.includes('class="text">081234567890</td>'));

    const kpiSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/shared/KpiStrip.tsx'), 'utf8');
    assert.ok(kpiSrc.includes('grid-cols-2 xl:grid-cols-4'));
    assert.ok(kpiSrc.includes('col-span-2 sm:col-span-1'));

    const toolbarSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/shared/Toolbar.tsx'), 'utf8');
    assert.ok(toolbarSrc.includes('flex-col gap-2.5 md:flex-row'));
    assert.ok(!toolbarSrc.includes('flex-1 sm:flex-initial justify-end'));

    const dataTableSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/shared/DataTable.tsx'), 'utf8');
    assert.ok(!dataTableSrc.includes('overflow-x-clip'));
    assert.ok(dataTableSrc.includes('overflow-x-auto'));
    assert.ok(dataTableSrc.includes('computeMinTableWidth'));

    const globalsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/globals.css'), 'utf8');
    assert.ok(globalsSrc.includes('@layer components'));
    assert.ok(globalsSrc.includes('webkit-search-cancel-button'));

    const csvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/csvExport.ts'), 'utf8');
    assert.ok(csvSrc.includes('Content-Security-Policy'));
    assert.match(csvSrc, /addEventListener\(\s*'afterprint'/);
    assert.ok(csvSrc.includes('mso-number-format: "\\\\@"'));

    const nextConfigSrc = fs.readFileSync(path.resolve(process.cwd(), 'next.config.ts'), 'utf8');
    assert.ok(nextConfigSrc.includes('X-Content-Type-Options'));
    assert.ok(nextConfigSrc.includes('X-Frame-Options'));
    assert.ok(nextConfigSrc.includes('poweredByHeader: false'));

    const sqlSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/20261208000000_product_catalog.sql'),
      'utf8'
    );
    assert.ok(sqlSrc.includes('SET search_path = pg_catalog'));
    assert.ok(sqlSrc.includes('CHECK (length(trim(name)) > 0)'));
  });
});
