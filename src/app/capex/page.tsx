'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Edit2, Plus, Trash2 } from 'lucide-react';
import { useOrders } from '@/context/OrderContext';
import {
  CapexEntry,
  CreateCapexInput,
  CreateRawMaterialInput,
  RawMaterialEntry,
} from '@/types/capex';
import { capexService, rawMaterialService } from '@/lib/supabase';
import {
  cn,
  formatDateShort,
  formatMonthLabel,
  formatPercent,
  formatRp,
  formatUnitQty,
  normalizeMaterialKey,
} from '@/lib/utils';
import {
  downloadCSVFile,
  downloadExcelFile,
  exportCapexToCSV,
  exportCapexToExcel,
  exportCapexToPDF,
  exportRawMaterialsToCSV,
  exportRawMaterialsToExcel,
  exportRawMaterialsToPDF,
} from '@/lib/csvExport';
import PageHeader from '@/components/shared/PageHeader';
import PeriodPicker from '@/components/shared/PeriodPicker';
import KpiStrip, { KpiStripItem } from '@/components/shared/KpiStrip';
import Toolbar, { ToolbarTab } from '@/components/shared/Toolbar';
import DataTable, { DataTableColumn } from '@/components/shared/DataTable';
import RowMenu from '@/components/shared/RowMenu';
import RowActions from '@/components/shared/RowActions';
import {
  EmptyState,
  ErrorState,
  SkeletonKpiStrip,
  SkeletonTable,
} from '@/components/shared/StateViews';
import { useToast } from '@/components/shared/ToastProvider';
import { CapexFormModal, RawMaterialFormModal } from '@/components/capex/CapexModals';

interface UnitPriceDelta {
  direction: 'up' | 'down';
  pct: number;
  prevPrice: number;
  prevDate: string;
}

function computeMaterialPriceDeltas(
  entries: RawMaterialEntry[]
): Map<string, UnitPriceDelta> {
  const groups = new Map<string, RawMaterialEntry[]>();
  for (const item of entries) {
    const key = normalizeMaterialKey(item.materialName);
    if (!key) continue;
    const list = groups.get(key) || [];
    list.push(item);
    groups.set(key, list);
  }

  const deltas = new Map<string, UnitPriceDelta>();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const chronological = [...list].sort((a, b) => {
      if (a.entryDate !== b.entryDate) return a.entryDate.localeCompare(b.entryDate);
      if (a.createdAt !== b.createdAt) return a.createdAt.localeCompare(b.createdAt);
      return a.id.localeCompare(b.id);
    });

    for (let i = 1; i < chronological.length; i++) {
      const prev = chronological[i - 1];
      const curr = chronological[i];
      if (prev.unitPrice > 0 && curr.unitPrice !== prev.unitPrice) {
        const diffPct = ((curr.unitPrice - prev.unitPrice) / prev.unitPrice) * 100;
        const absRounded = Math.round(Math.abs(diffPct) * 10) / 10;
        if (absRounded > 0) {
          deltas.set(curr.id, {
            direction: diffPct > 0 ? 'up' : 'down',
            pct: absRounded,
            prevPrice: prev.unitPrice,
            prevDate: prev.entryDate,
          });
        }
      }
    }
  }

  return deltas;
}

let cachedCapexList: CapexEntry[] | null = null;
let cachedRawMaterialsList: RawMaterialEntry[] | null = null;

export default function CapexPage() {
  const { selectedMonth, setSelectedMonth, availableMonths = [] } = useOrders();
  const { showToast } = useToast();

  const [capexList, setCapexList] = useState<CapexEntry[]>(() => cachedCapexList ?? []);
  const [rawMaterialsList, setRawMaterialsList] = useState<RawMaterialEntry[]>(
    () => cachedRawMaterialsList ?? [],
  );
  const [loading, setLoading] = useState<boolean>(
    () => cachedCapexList === null || cachedRawMaterialsList === null,
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'CAPEX' | 'RAW_MATERIAL'>('ALL');
  // Keep "ALL" scoped locally so Dashboard shared month selection never breaks.
  const [showAllMonths, setShowAllMonths] = useState<boolean>(false);

  const [isCapexModalOpen, setIsCapexModalOpen] = useState<boolean>(false);
  const [editingCapex, setEditingCapex] = useState<CapexEntry | null>(null);
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState<boolean>(false);
  const [editingMaterial, setEditingMaterial] = useState<RawMaterialEntry | null>(null);
  const [expandedCapexIds, setExpandedCapexIds] = useState<string[]>([]);
  const [expandedMaterialIds, setExpandedMaterialIds] = useState<string[]>([]);

  const toggleExpandCapex = (id: string) =>
    setExpandedCapexIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  const toggleExpandMaterial = (id: string) =>
    setExpandedMaterialIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const [addMenuOpen, setAddMenuOpen] = useState<boolean>(false);
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const addMenuRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const addMenuId = useId();
  const exportMenuId = useId();

  const pendingDeleteCommitsRef = useRef<Map<string, () => void>>(new Map());

  useEffect(() => {
    if (!loading) {
      cachedCapexList = capexList;
      cachedRawMaterialsList = rawMaterialsList;
    }
  }, [capexList, rawMaterialsList, loading]);

  const loadData = async (showSpinner = true) => {
    if (showSpinner && (cachedCapexList === null || cachedRawMaterialsList === null)) {
      setLoading(true);
    }
    setLoadError(null);
    try {
      const [capexData, materialsData] = await Promise.all([
        capexService.getCapexEntries(),
        rawMaterialService.getRawMaterialEntries(),
      ]);
      cachedCapexList = capexData;
      cachedRawMaterialsList = materialsData;
      setCapexList(capexData);
      setRawMaterialsList(materialsData);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat data belanja modal dan bahan.';
      setLoadError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      capexService.getCapexEntries(),
      rawMaterialService.getRawMaterialEntries(),
    ])
      .then(([capexData, materialsData]) => {
        if (!active) return;
        cachedCapexList = capexData;
        cachedRawMaterialsList = materialsData;
        setCapexList(capexData);
        setRawMaterialsList(materialsData);
      })
      .catch((err) => {
        if (!active) return;
        if (cachedCapexList === null || cachedRawMaterialsList === null) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Gagal memuat data belanja modal dan bahan.';
          setLoadError(msg);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Flush any pending soft deletes cleanly before unmount.
  useEffect(() => {
    const commits = pendingDeleteCommitsRef.current;
    return () => {
      commits.forEach((flush) => flush());
      commits.clear();
    };
  }, []);

  useEffect(() => {
    if (!addMenuOpen && !exportMenuOpen) return;

    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (addMenuOpen && !addMenuRef.current?.contains(target)) {
        setAddMenuOpen(false);
      }
      if (exportMenuOpen && !exportMenuRef.current?.contains(target)) {
        setExportMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAddMenuOpen(false);
        setExportMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [addMenuOpen, exportMenuOpen]);

  const effectivePeriod = showAllMonths ? 'ALL' : selectedMonth;

  const displayMonths = useMemo(() => {
    const set = new Set<string>();
    if (selectedMonth && selectedMonth !== 'ALL') set.add(selectedMonth);
    availableMonths.forEach((m) => {
      if (m && m !== 'ALL') set.add(m);
    });
    capexList.forEach((c) => {
      if (c.entryDate && c.entryDate.length >= 7) set.add(c.entryDate.slice(0, 7));
    });
    rawMaterialsList.forEach((m) => {
      if (m.entryDate && m.entryDate.length >= 7) set.add(m.entryDate.slice(0, 7));
    });
    return Array.from(set).sort().reverse();
  }, [availableMonths, selectedMonth, capexList, rawMaterialsList]);

  const handlePeriodChange = (nextMonth: string) => {
    if (nextMonth === 'ALL') {
      setShowAllMonths(true);
    } else {
      setShowAllMonths(false);
      setSelectedMonth(nextMonth);
    }
  };

  // Period-scoped datasets drive header summary, KPI strip, and tab counters.
  const periodCapex = useMemo(() => {
    if (!effectivePeriod || effectivePeriod === 'ALL') return capexList;
    return capexList.filter((item) => item.entryDate.startsWith(effectivePeriod));
  }, [capexList, effectivePeriod]);

  const periodMaterials = useMemo(() => {
    if (!effectivePeriod || effectivePeriod === 'ALL') return rawMaterialsList;
    return rawMaterialsList.filter((item) => item.entryDate.startsWith(effectivePeriod));
  }, [rawMaterialsList, effectivePeriod]);

  const filteredCapex = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return periodCapex;
    return periodCapex.filter(
      (item) =>
        item.itemName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q))
    );
  }, [periodCapex, searchQuery]);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return periodMaterials;
    return periodMaterials.filter(
      (item) =>
        item.materialName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q) ||
        (item.notes && item.notes.toLowerCase().includes(q))
    );
  }, [periodMaterials, searchQuery]);

  // Price deltas always check full history so price jumps across prior months surface accurately.
  const priceDeltaMap = useMemo(
    () => computeMaterialPriceDeltas(rawMaterialsList),
    [rawMaterialsList]
  );

  const totalCapexAmount = useMemo(
    () => periodCapex.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0),
    [periodCapex]
  );

  const totalMaterialsAmount = useMemo(
    () => periodMaterials.reduce((acc, curr) => acc + (Number(curr.totalAmount) || 0), 0),
    [periodMaterials]
  );

  const totalSpending = totalCapexAmount + totalMaterialsAmount;
  const totalTransactions = periodCapex.length + periodMaterials.length;

  const kpiItems: KpiStripItem[] = useMemo(
    () => [
      {
        id: 'capex-total-spending',
        label: effectivePeriod === 'ALL' ? 'Total belanja' : 'Total belanja bulan ini',
        primary: true,
        tone: 'accent',
        value: formatRp(totalSpending),
        supportingText: `${totalTransactions} transaksi`,
      },
      {
        id: 'capex-assets',
        label: 'Belanja modal',
        value: formatRp(totalCapexAmount),
        supportingText: `${periodCapex.length} aset`,
      },
      {
        id: 'capex-materials',
        label: 'Bahan baku',
        value: formatRp(totalMaterialsAmount),
        supportingText: `${periodMaterials.length} nota`,
      },
    ],
    [
      effectivePeriod,
      totalSpending,
      totalTransactions,
      totalCapexAmount,
      periodCapex.length,
      totalMaterialsAmount,
      periodMaterials.length,
    ]
  );

  const tabs: ToolbarTab[] = [
    { id: 'ALL', label: 'Semua', count: periodCapex.length + periodMaterials.length, tone: 'mint' },
    { id: 'CAPEX', label: 'Capex', count: periodCapex.length, tone: 'lavender' },
    { id: 'RAW_MATERIAL', label: 'Bahan baku', count: periodMaterials.length, tone: 'cyan' },
  ];

  // Capex create / edit
  const handleSaveCapex = async (data: CreateCapexInput) => {
    if (editingCapex) {
      const targetId = editingCapex.id;
      const prev = [...capexList];
      const optimisticUpdated: CapexEntry = {
        ...editingCapex,
        itemName: data.itemName,
        category: data.category,
        amount: Number(data.amount) || 0,
        entryDate: data.entryDate,
        description: data.description,
        updatedAt: new Date().toISOString(),
      };
      setCapexList((curr) => curr.map((c) => (c.id === targetId ? optimisticUpdated : c)));
      setIsCapexModalOpen(false);
      setEditingCapex(null);

      try {
        const result = await capexService.updateCapexEntry(targetId, data);
        if (result) {
          setCapexList((curr) => curr.map((c) => (c.id === targetId ? result : c)));
        }
        showToast({ message: 'Data capex diperbarui', tone: 'success' });
      } catch {
        setCapexList(prev);
        showToast({ message: 'Gagal memperbarui data capex', tone: 'error' });
      }
      return;
    }

    const tempId = `temp-cpx-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const optimisticNew: CapexEntry = {
      id: tempId,
      itemName: data.itemName,
      category: data.category,
      amount: Number(data.amount) || 0,
      entryDate: data.entryDate,
      description: data.description,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setCapexList((curr) => [optimisticNew, ...curr]);
    setIsCapexModalOpen(false);

    try {
      const created = await capexService.createCapexEntry(data);
      setCapexList((curr) => curr.map((c) => (c.id === tempId ? created : c)));
      showToast({ message: 'Belanja modal ditambahkan', tone: 'success' });
    } catch {
      setCapexList((curr) => curr.filter((c) => c.id !== tempId));
      showToast({ message: 'Gagal menyimpan capex', tone: 'error' });
    }
  };

  // Raw Material create / edit
  const handleSaveMaterial = async (data: CreateRawMaterialInput) => {
    const safeQty = Number(data.quantity) || 1;
    const safeUnitPrice = Number(data.unitPrice) || 0;
    const calcTotal = data.totalAmount ?? Math.round(safeQty * safeUnitPrice);

    if (editingMaterial) {
      const targetId = editingMaterial.id;
      const prev = [...rawMaterialsList];
      const optimisticUpdated: RawMaterialEntry = {
        ...editingMaterial,
        materialName: data.materialName,
        category: data.category,
        supplier: data.supplier,
        quantity: safeQty,
        qty: safeQty,
        unit: data.unit,
        unitPrice: safeUnitPrice,
        totalAmount: calcTotal,
        entryDate: data.entryDate,
        notes: data.notes,
        updatedAt: new Date().toISOString(),
      };
      setRawMaterialsList((curr) =>
        curr.map((m) => (m.id === targetId ? optimisticUpdated : m))
      );
      setIsMaterialModalOpen(false);
      setEditingMaterial(null);

      try {
        const result = await rawMaterialService.updateRawMaterialEntry(targetId, data);
        if (result) {
          setRawMaterialsList((curr) =>
            curr.map((m) => (m.id === targetId ? result : m))
          );
        }
        showToast({ message: 'Catatan bahan baku diperbarui', tone: 'success' });
      } catch {
        setRawMaterialsList(prev);
        showToast({ message: 'Gagal memperbarui bahan baku', tone: 'error' });
      }
      return;
    }

    const tempId = `temp-mat-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const optimisticNew: RawMaterialEntry = {
      id: tempId,
      materialName: data.materialName,
      category: data.category,
      supplier: data.supplier,
      quantity: safeQty,
      qty: safeQty,
      unit: data.unit,
      unitPrice: safeUnitPrice,
      totalAmount: calcTotal,
      entryDate: data.entryDate,
      notes: data.notes,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setRawMaterialsList((curr) => [optimisticNew, ...curr]);
    setIsMaterialModalOpen(false);

    try {
      const created = await rawMaterialService.createRawMaterialEntry(data);
      setRawMaterialsList((curr) =>
        curr.map((m) => (m.id === tempId ? created : m))
      );
      showToast({ message: 'Bahan baku berhasil dicatat', tone: 'success' });
    } catch {
      setRawMaterialsList((curr) => curr.filter((m) => m.id !== tempId));
      showToast({ message: 'Gagal mencatat bahan baku', tone: 'error' });
    }
  };

  // Soft delete with 8s undo for both sections
  const handleSoftDeleteCapex = (entry: CapexEntry) => {
    const key = `capex:${entry.id}`;
    setCapexList((curr) => curr.filter((c) => c.id !== entry.id));

    const commit = () => {
      pendingDeleteCommitsRef.current.delete(key);
      void capexService.deleteCapexEntry(entry.id).catch(() => {
        setCapexList((curr) => [entry, ...curr]);
        showToast({ message: `Gagal menghapus ${entry.itemName}`, tone: 'error' });
      });
    };

    const timer = window.setTimeout(commit, 8000);
    pendingDeleteCommitsRef.current.set(key, () => {
      window.clearTimeout(timer);
      commit();
    });

    showToast({
      message: `${entry.itemName} dihapus`,
      tone: 'neutral',
      durationMs: 8000,
      onUndo: () => {
        window.clearTimeout(timer);
        pendingDeleteCommitsRef.current.delete(key);
        setCapexList((curr) => {
          if (curr.some((c) => c.id === entry.id)) return curr;
          return [entry, ...curr].sort((a, b) => b.entryDate.localeCompare(a.entryDate));
        });
      },
    });
  };

  const handleSoftDeleteMaterial = (entry: RawMaterialEntry) => {
    const key = `mat:${entry.id}`;
    setRawMaterialsList((curr) => curr.filter((m) => m.id !== entry.id));

    const commit = () => {
      pendingDeleteCommitsRef.current.delete(key);
      void rawMaterialService.deleteRawMaterialEntry(entry.id).catch(() => {
        setRawMaterialsList((curr) => [entry, ...curr]);
        showToast({ message: `Gagal menghapus ${entry.materialName}`, tone: 'error' });
      });
    };

    const timer = window.setTimeout(commit, 8000);
    pendingDeleteCommitsRef.current.set(key, () => {
      window.clearTimeout(timer);
      commit();
    });

    showToast({
      message: `${entry.materialName} dihapus`,
      tone: 'neutral',
      durationMs: 8000,
      onUndo: () => {
        window.clearTimeout(timer);
        pendingDeleteCommitsRef.current.delete(key);
        setRawMaterialsList((curr) => {
          if (curr.some((m) => m.id === entry.id)) return curr;
          return [entry, ...curr].sort((a, b) => b.entryDate.localeCompare(a.entryDate));
        });
      },
    });
  };

  const materialColumns: DataTableColumn<RawMaterialEntry>[] = [
    {
      key: 'date',
      header: 'Tanggal',
      colWidth: '94px',
      priority: 'secondary',
      cellClassName: 'whitespace-nowrap text-[var(--text-muted)] font-mono-num',
      renderCell: (m) => formatDateShort(m.entryDate),
    },
    {
      key: 'name',
      header: 'Nama Bahan',
      colWidth: 'auto',
      priority: 'core',
      cellClassName: 'min-w-0',
      renderCell: (m) => (
        <div
          className="min-w-0 leading-tight"
          title={m.notes ? `${m.materialName}, ${m.notes}` : m.materialName}
        >
          <div className="font-semibold text-[13px] text-[var(--text)] truncate">
            {m.materialName}
          </div>
          <div className="text-[11.5px] text-[var(--text-muted)] truncate mt-0.5">
            {formatDateShort(m.entryDate)} · {formatUnitQty(m.quantity ?? m.qty ?? 1, m.unit)}
            {m.supplier ? ` · ${m.supplier}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Kategori',
      colWidth: '136px',
      priority: 'secondary',
      cellClassName: 'whitespace-nowrap',
      renderCell: (m) => (
        <span className="inline-flex h-6 items-center rounded-full bg-[var(--badge-blue-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--badge-blue-fg)] whitespace-nowrap">
          {m.category}
        </span>
      ),
    },
    {
      key: 'supplier',
      header: 'Supplier',
      colWidth: '124px',
      priority: 'secondary',
      cellClassName: 'min-w-0',
      renderCell: (m) => (
        <div className="truncate text-[12.5px] text-[var(--text-muted)]" title={m.supplier || '-'}>
          {m.supplier || '-'}
        </div>
      ),
    },
    {
      key: 'volume',
      header: 'Volume',
      align: 'right',
      colWidth: '82px',
      priority: 'secondary',
      cellClassName: 'whitespace-nowrap font-mono-num',
      renderCell: (m) => formatUnitQty(m.quantity ?? m.qty ?? 1, m.unit),
    },
    {
      key: 'unitPrice',
      header: 'Harga Satuan',
      align: 'right',
      colWidth: '148px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap font-mono-num',
      renderCell: (m) => {
        const delta = priceDeltaMap.get(m.id);
        return (
          <div className="inline-flex items-center justify-end gap-1.5">
            <span className="text-[13px] text-[var(--text)]">
              {formatRp(m.unitPrice)}
            </span>
            {delta && (
              <span
                title={`${formatRp(delta.prevPrice)} pada ${formatDateShort(delta.prevDate)} -> ${formatRp(m.unitPrice)}`}
                aria-label={`Harga satuan ${delta.direction === 'up' ? 'naik' : 'turun'} ${formatPercent(delta.pct)} dari ${formatRp(delta.prevPrice)} pada ${formatDateShort(delta.prevDate)}`}
                className={cn(
                  'inline-flex h-5 items-center rounded-full px-2 text-[10.5px] font-bold font-mono-num whitespace-nowrap',
                  delta.direction === 'up'
                    ? 'bg-[var(--badge-orange-bg)] text-[var(--badge-orange-fg)]'
                    : 'bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)]'
                )}
              >
                {delta.direction === 'up' ? '▲' : '▼'} {formatPercent(delta.pct)}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      colWidth: '112px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap font-mono-num font-semibold text-[var(--text)]',
      renderCell: (m) => formatRp(m.totalAmount),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      colWidth: '132px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap',
      renderCell: (m) => (
        <RowActions
          itemLabel={`bahan baku ${m.materialName}`}
          isExpanded={expandedMaterialIds.includes(m.id)}
          onToggleExpand={() => toggleExpandMaterial(m.id)}
          onDelete={() => handleSoftDeleteMaterial(m)}
          menuItems={[
            {
              id: 'edit',
              label: 'Edit catatan',
              icon: <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />,
              onSelect: () => {
                setEditingMaterial(m);
                setIsMaterialModalOpen(true);
              },
            },
            {
              id: 'delete',
              label: 'Hapus',
              icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
              tone: 'danger',
              onSelect: () => handleSoftDeleteMaterial(m),
            },
          ]}
        />
      ),
    },
  ];

  const capexColumns: DataTableColumn<CapexEntry>[] = [
    {
      key: 'date',
      header: 'Tanggal',
      colWidth: '104px',
      priority: 'secondary',
      cellClassName: 'whitespace-nowrap text-[var(--text-muted)] font-mono-num',
      renderCell: (c) => formatDateShort(c.entryDate),
    },
    {
      key: 'name',
      header: 'Nama Aset / Barang',
      colWidth: 'auto',
      priority: 'core',
      cellClassName: 'min-w-0',
      renderCell: (c) => (
        <div
          className="min-w-0 leading-tight"
          title={c.description ? `${c.itemName}, ${c.description}` : c.itemName}
        >
          <div className="font-semibold text-[13px] text-[var(--text)] truncate">
            {c.itemName}
          </div>
          <div className="text-[11.5px] text-[var(--text-muted)] truncate mt-0.5">
            {formatDateShort(c.entryDate)} · {c.category}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Kategori',
      colWidth: '164px',
      priority: 'secondary',
      cellClassName: 'whitespace-nowrap',
      renderCell: (c) => (
        <span className="inline-flex h-6 items-center rounded-full bg-[var(--badge-purple-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--badge-purple-fg)] whitespace-nowrap">
          {c.category}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Total',
      align: 'right',
      colWidth: '126px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap font-mono-num font-semibold text-[var(--text)]',
      renderCell: (c) => formatRp(c.amount),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      colWidth: '132px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap',
      renderCell: (c) => (
        <RowActions
          itemLabel={`capex ${c.itemName}`}
          isExpanded={expandedCapexIds.includes(c.id)}
          onToggleExpand={() => toggleExpandCapex(c.id)}
          onDelete={() => handleSoftDeleteCapex(c)}
          menuItems={[
            {
              id: 'edit',
              label: 'Edit capex',
              icon: <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />,
              onSelect: () => {
                setEditingCapex(c);
                setIsCapexModalOpen(true);
              },
            },
            {
              id: 'delete',
              label: 'Hapus',
              icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
              tone: 'danger',
              onSelect: () => handleSoftDeleteCapex(c),
            },
          ]}
        />
      ),
    },
  ];

  const PRIMARY_ADD_LABELS: Record<'ALL' | 'CAPEX' | 'RAW_MATERIAL', string> = {
    ALL: 'Tambah',
    CAPEX: 'Tambah capex',
    RAW_MATERIAL: 'Tambah bahan',
  };
  const primaryButtonLabel = PRIMARY_ADD_LABELS[activeTab];

  const handlePrimaryClick = () => {
    if (activeTab === 'CAPEX') {
      setEditingCapex(null);
      setIsCapexModalOpen(true);
      return;
    }
    if (activeTab === 'RAW_MATERIAL') {
      setEditingMaterial(null);
      setIsMaterialModalOpen(true);
      return;
    }
    setAddMenuOpen((prev) => !prev);
  };

  const showCapexSection = activeTab === 'ALL' || activeTab === 'CAPEX';
  const showMaterialsSection = activeTab === 'ALL' || activeTab === 'RAW_MATERIAL';

  const headerSummary = loading
    ? 'Memuat data pengeluaran workshop...'
    : `${periodMaterials.length} nota bahan · ${periodCapex.length} capex · Total ${formatRp(totalSpending)}`;

  const hasActiveSearch = searchQuery.trim().length > 0;
  const bothFilteredEmpty =
    filteredCapex.length === 0 && filteredMaterials.length === 0;

  return (
    <div>
      <PageHeader
        title="Capex & Bahan"
        summary={headerSummary}
        actions={
          <>
            <PeriodPicker
              id="capex-month-select"
              label="Periode"
              value={effectivePeriod}
              onChange={handlePeriodChange}
              months={displayMonths}
              includeAllOption
              allLabel="Semua bulan"
            />

            {/* Report export menu ("⋯") consolidating Capex & Raw Materials reports */}
            <div ref={exportMenuRef} className="relative">
              <button
                type="button"
                aria-label="Unduh laporan Capex & Bahan baku"
                aria-haspopup="menu"
                aria-expanded={exportMenuOpen}
                aria-controls={exportMenuOpen ? exportMenuId : undefined}
                title="Unduh laporan"
                onClick={() => setExportMenuOpen((prev) => !prev)}
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--surface-muted)] text-[14px] font-medium text-[var(--text)] hover:brightness-95 transition-[filter]"
              >
                <span aria-hidden="true">⋯</span>
              </button>

              {exportMenuOpen && (
                <div
                  id={exportMenuId}
                  role="menu"
                  aria-label="Opsi unduhan laporan pengeluaran"
                  className="absolute right-0 mt-1.5 w-60 rounded-[16px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-1.5 popover-shadow z-50"
                >
                  <div className="px-2.5 py-1 text-[12px] font-semibold text-[var(--text-muted)]">
                    Bahan baku ({filteredMaterials.length})
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const content = exportRawMaterialsToExcel(
                        filteredMaterials,
                        `Laporan Bahan Baku (${formatMonthLabel(effectivePeriod)})`
                      );
                      downloadExcelFile(
                        `eganci-bahan-owner-${effectivePeriod || 'all'}.xls`,
                        content
                      );
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-[13px] text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    Unduh Excel Bahan (.xls)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      exportRawMaterialsToPDF(
                        filteredMaterials,
                        formatMonthLabel(effectivePeriod)
                      );
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-[13px] text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    Cetak PDF Bahan
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const csv = exportRawMaterialsToCSV(filteredMaterials);
                      downloadCSVFile(
                        `eganci-bahan-${effectivePeriod || 'all'}.csv`,
                        csv
                      );
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-[13px] text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    Unduh CSV Bahan Baku
                  </button>

                  <div className="my-1 border-t border-[var(--border)]" />

                  <div className="px-2.5 py-1 text-[12px] font-semibold text-[var(--text-muted)]">
                    Belanja modal ({filteredCapex.length})
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const content = exportCapexToExcel(
                        filteredCapex,
                        `Laporan Capex (${formatMonthLabel(effectivePeriod)})`
                      );
                      downloadExcelFile(
                        `eganci-capex-owner-${effectivePeriod || 'all'}.xls`,
                        content
                      );
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-[13px] text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    Unduh Excel Capex (.xls)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      exportCapexToPDF(
                        filteredCapex,
                        formatMonthLabel(effectivePeriod)
                      );
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-[13px] text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    Cetak PDF Capex
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const csv = exportCapexToCSV(filteredCapex);
                      downloadCSVFile(
                        `eganci-capex-${effectivePeriod || 'all'}.csv`,
                        csv
                      );
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-[13px] text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    Unduh CSV Capex
                  </button>
                </div>
              )}
            </div>

            {/* Single Primary CTA ("Tambah" menu on ALL, direct add on filtered tab) */}
            <div ref={addMenuRef} className="relative">
              <button
                type="button"
                onClick={handlePrimaryClick}
                aria-haspopup={activeTab === 'ALL' ? 'menu' : undefined}
                aria-expanded={activeTab === 'ALL' ? addMenuOpen : undefined}
                aria-controls={activeTab === 'ALL' && addMenuOpen ? addMenuId : undefined}
                className="inline-flex h-[38px] items-center gap-2.5 rounded-full bg-[var(--accent)] pl-4 pr-2.5 text-[13px] font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
              >
                <span>{primaryButtonLabel}</span>
                <span
                  aria-hidden="true"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-fg)] text-[#ffffff]"
                >
                  {activeTab === 'ALL' ? (
                    <ChevronDown className="w-3 h-3" strokeWidth={2.6} />
                  ) : (
                    <Plus className="w-3 h-3" strokeWidth={2.6} />
                  )}
                </span>
              </button>

              {activeTab === 'ALL' && addMenuOpen && (
                <div
                  id={addMenuId}
                  role="menu"
                  aria-label="Pilih jenis catatan baru"
                  className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-48 max-w-[calc(100vw-2rem)] rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-1.5 popover-shadow z-50"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAddMenuOpen(false);
                      setEditingMaterial(null);
                      setIsMaterialModalOpen(true);
                    }}
                    className="flex w-full items-center rounded-md px-2.5 py-2 text-left text-[13px] font-medium text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    Tambah bahan baku
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAddMenuOpen(false);
                      setEditingCapex(null);
                      setIsCapexModalOpen(true);
                    }}
                    className="flex w-full items-center rounded-md px-2.5 py-2 text-left text-[13px] font-medium text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    Tambah capex
                  </button>
                </div>
              )}
            </div>
          </>
        }
      />

      {loading ? (
        <>
          <SkeletonKpiStrip count={3} />
          <SkeletonTable rows={6} />
        </>
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void loadData()} />
      ) : (
        <>
          <KpiStrip items={kpiItems} />

          <Toolbar
            tabs={tabs}
            activeTab={activeTab}
            onTabChange={(id) => setActiveTab(id as 'ALL' | 'CAPEX' | 'RAW_MATERIAL')}
            tabListLabel="Jenis catatan pengeluaran"
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchLabel="Cari capex atau bahan baku"
            searchPlaceholder="Cari nama barang, bahan, atau supplier"
          />

          {hasActiveSearch && bothFilteredEmpty ? (
            <EmptyState
              variant="empty-filter"
              onResetFilter={() => setSearchQuery('')}
            />
          ) : (
            <div className="space-y-4">
              {/* Collapsible Capex section (56px bar when 0 rows in ALL tab) */}
              {showCapexSection && (
                <section aria-labelledby="capex-section-heading">
                  {filteredCapex.length === 0 ? (
                    activeTab === 'CAPEX' ? (
                      capexList.length === 0 ? (
                        <EmptyState
                          variant="empty-data"
                          title="Belum ada belanja modal"
                          description="Catat pembelian mesin, alat sablon, atau perlengkapan workshop."
                          actionLabel="Tambah capex"
                          onAction={() => {
                            setEditingCapex(null);
                            setIsCapexModalOpen(true);
                          }}
                        />
                      ) : periodCapex.length === 0 ? (
                        <EmptyState
                          variant="empty-period"
                          periodLabel={formatMonthLabel(effectivePeriod)}
                        />
                      ) : (
                        <EmptyState
                          variant="empty-filter"
                          onResetFilter={() => setSearchQuery('')}
                        />
                      )
                    ) : (
                      <div className="flex min-h-[56px] items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2">
                        <span
                          id="capex-section-heading"
                          className="text-[13px] text-[var(--text-muted)]"
                        >
                          Belum ada belanja modal
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCapex(null);
                            setIsCapexModalOpen(true);
                          }}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--control-border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Tambah capex</span>
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h2
                          id="capex-section-heading"
                          className="text-[13px] font-semibold text-[var(--text)]"
                        >
                          Belanja modal ({filteredCapex.length})
                        </h2>
                        <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
                          {formatRp(totalCapexAmount)}
                        </span>
                      </div>

                      <DataTable
                        caption="Daftar belanja modal workshop"
                        rows={filteredCapex}
                        getRowId={(c) => c.id}
                        columns={capexColumns}
                        fixedLayout
                        expandTriggerInActions
                        expandedIds={expandedCapexIds}
                        onToggleExpand={toggleExpandCapex}
                        renderExpandedRow={(c) => (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
                            <div>
                              <span className="block text-[12px] text-[var(--text-muted)]">Tanggal & Kategori</span>
                              <span className="font-medium font-mono-num">{formatDateShort(c.entryDate)}</span> ·{' '}
                              <span className="font-semibold">{c.category}</span>
                            </div>
                            <div>
                              <span className="block text-[12px] text-[var(--text-muted)]">Total Nilai</span>
                              <span className="font-bold font-mono-num">{formatRp(c.amount)}</span>
                            </div>
                            <div>
                              <span className="block text-[12px] text-[var(--text-muted)]">Deskripsi</span>
                              <span>{c.description || 'Tidak ada catatan tambahan'}</span>
                            </div>
                          </div>
                        )}
                        renderMobileCard={(c, { isExpanded }) => (
                          <article className="rounded-[16px] bg-[var(--surface-elevated)] px-3.5 py-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => toggleExpandCapex(c.id)}
                                aria-expanded={isExpanded}
                                className="min-w-0 flex-1 text-left font-semibold text-[13.5px] text-[var(--text)] truncate"
                                title={c.itemName}
                              >
                                {c.itemName}
                              </button>
                              <span className="font-semibold text-[13px] font-mono-num text-[var(--text)] shrink-0">
                                {formatRp(c.amount)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--text-muted)]">
                              <span className="truncate">
                                {c.category} · {formatDateShort(c.entryDate)}
                              </span>
                              <div className="inline-flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCapex(c);
                                    setIsCapexModalOpen(true);
                                  }}
                                  aria-label={`Edit capex ${c.itemName}`}
                                  className="touch-target-44 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text)]"
                                >
                                  <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <RowMenu
                                  ariaLabel={`Menu aksi untuk ${c.itemName}`}
                                  items={[
                                    {
                                      id: 'delete',
                                      label: 'Hapus',
                                      icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
                                      tone: 'danger',
                                      onSelect: () => handleSoftDeleteCapex(c),
                                    },
                                  ]}
                                />
                              </div>
                            </div>
                            {isExpanded && (
                              <div className="pt-2 border-t border-[var(--border)] text-[12.5px] text-[var(--text-muted)]">
                                <span className="font-medium text-[var(--text)]">Deskripsi: </span>
                                {c.description || 'Tidak ada catatan tambahan'}
                              </div>
                            )}
                          </article>
                        )}
                      />
                    </div>
                  )}
                </section>
              )}

              {/* Recurring Raw Materials section */}
              {showMaterialsSection && (
                <section aria-labelledby="materials-section-heading">
                  {filteredMaterials.length === 0 ? (
                    activeTab === 'RAW_MATERIAL' ? (
                      rawMaterialsList.length === 0 ? (
                        <EmptyState
                          variant="empty-data"
                          title="Belum ada pembelian bahan baku"
                          description="Catat pembelian akrilik, tinta, ring, atau kemasan untuk melacak kenaikan harga beli."
                          actionLabel="Tambah bahan baku"
                          onAction={() => {
                            setEditingMaterial(null);
                            setIsMaterialModalOpen(true);
                          }}
                        />
                      ) : periodMaterials.length === 0 ? (
                        <EmptyState
                          variant="empty-period"
                          periodLabel={formatMonthLabel(effectivePeriod)}
                        />
                      ) : (
                        <EmptyState
                          variant="empty-filter"
                          onResetFilter={() => setSearchQuery('')}
                        />
                      )
                    ) : (
                      <div className="flex min-h-[56px] items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2">
                        <span
                          id="materials-section-heading"
                          className="text-[13px] text-[var(--text-muted)]"
                        >
                          Belum ada pembelian bahan baku pada periode ini
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMaterial(null);
                            setIsMaterialModalOpen(true);
                          }}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--control-border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Tambah bahan</span>
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h2
                          id="materials-section-heading"
                          className="text-[13px] font-semibold text-[var(--text)]"
                        >
                          Pembelian bahan baku ({filteredMaterials.length})
                        </h2>
                        <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
                          {formatRp(totalMaterialsAmount)}
                        </span>
                      </div>

                      <DataTable
                        caption="Daftar pembelian bahan baku dan perbandingan harga satuan"
                        rows={filteredMaterials}
                        getRowId={(m) => m.id}
                        columns={materialColumns}
                        fixedLayout
                        expandTriggerInActions
                        expandedIds={expandedMaterialIds}
                        onToggleExpand={toggleExpandMaterial}
                        renderExpandedRow={(m) => (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
                            <div className="space-y-1">
                              <span className="block text-[12px] text-[var(--text-muted)]">Tanggal & Supplier</span>
                              <p className="font-medium font-mono-num">{formatDateShort(m.entryDate)}</p>
                              <p>Supplier: <strong className="font-semibold">{m.supplier || '-'}</strong></p>
                              <p>Kategori: <strong className="font-semibold">{m.category}</strong></p>
                            </div>
                            <div className="space-y-1 font-mono-num">
                              <span className="block font-sans text-[12px] text-[var(--text-muted)]">Volume & Harga</span>
                              <p>Volume: {formatUnitQty(m.quantity ?? m.qty ?? 1, m.unit)}</p>
                              <p>Satuan: {formatRp(m.unitPrice)}</p>
                              <p className="font-bold">Total: {formatRp(m.totalAmount)}</p>
                            </div>
                            <div className="space-y-1">
                              <span className="block text-[12px] text-[var(--text-muted)]">Catatan</span>
                              <p>{m.notes || 'Tidak ada catatan tambahan'}</p>
                            </div>
                          </div>
                        )}
                        renderMobileCard={(m, { isExpanded }) => {
                          const delta = priceDeltaMap.get(m.id);
                          return (
                            <article className="rounded-[16px] bg-[var(--surface-elevated)] px-3.5 py-3 space-y-1.5">
                              {/* Line 1 */}
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => toggleExpandMaterial(m.id)}
                                  aria-expanded={isExpanded}
                                  className="min-w-0 flex-1 text-left font-semibold text-[13.5px] text-[var(--text)] truncate"
                                  title={m.materialName}
                                >
                                  {m.materialName}
                                </button>
                                <span className="font-semibold text-[13px] font-mono-num text-[var(--text)] shrink-0">
                                  {formatRp(m.totalAmount)}
                                </span>
                              </div>

                              {/* Line 2 */}
                              <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--text-muted)]">
                                <span className="truncate">
                                  {m.supplier || m.category} · {formatUnitQty(m.quantity ?? m.qty ?? 1, m.unit)}
                                </span>
                                <span className="font-mono-num shrink-0 inline-flex items-center gap-1">
                                  <span>{formatRp(m.unitPrice)}/unit</span>
                                  {delta && (
                                    <span
                                      className={cn(
                                        'rounded-full px-1.5 py-0.5 text-[10.5px] font-bold',
                                        delta.direction === 'up'
                                          ? 'bg-[var(--badge-orange-bg)] text-[var(--badge-orange-fg)]'
                                          : 'bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)]'
                                      )}
                                    >
                                      {delta.direction === 'up' ? '▲' : '▼'} {formatPercent(delta.pct)}
                                    </span>
                                  )}
                                </span>
                              </div>

                              {/* Line 3 */}
                              <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--text-muted)]">
                                <span className="font-mono-num truncate">
                                  {formatDateShort(m.entryDate)} · {m.category}
                                </span>
                                <div className="inline-flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMaterial(m);
                                      setIsMaterialModalOpen(true);
                                    }}
                                    aria-label={`Edit bahan baku ${m.materialName}`}
                                    className="touch-target-44 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text)]"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                  <RowMenu
                                    ariaLabel={`Menu aksi untuk ${m.materialName}`}
                                    items={[
                                      {
                                        id: 'delete',
                                        label: 'Hapus',
                                        icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
                                        tone: 'danger',
                                        onSelect: () => handleSoftDeleteMaterial(m),
                                      },
                                    ]}
                                  />
                                </div>
                              </div>

                              {isExpanded && (
                                <div className="pt-2 border-t border-[var(--border)] text-[12.5px] text-[var(--text-muted)] space-y-0.5">
                                  <p>
                                    <span className="font-medium text-[var(--text)]">Supplier: </span>
                                    {m.supplier || '-'}
                                  </p>
                                  <p>
                                    <span className="font-medium text-[var(--text)]">Catatan: </span>
                                    {m.notes || 'Tidak ada catatan tambahan'}
                                  </p>
                                </div>
                              )}
                            </article>
                          );
                        }}
                      />
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </>
      )}

      {isCapexModalOpen && (
        <CapexFormModal
          entry={editingCapex}
          onClose={() => {
            setIsCapexModalOpen(false);
            setEditingCapex(null);
          }}
          onSave={handleSaveCapex}
        />
      )}

      {isMaterialModalOpen && (
        <RawMaterialFormModal
          entry={editingMaterial}
          onClose={() => {
            setIsMaterialModalOpen(false);
            setEditingMaterial(null);
          }}
          onSave={handleSaveMaterial}
        />
      )}
    </div>
  );
}
