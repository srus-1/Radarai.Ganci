'use client';

import React, { useId, useState } from 'react';
import { Check, Copy, Delete, GripHorizontal, RotateCcw, X } from 'lucide-react';
import {
  CalculatorOperator,
  CalculatorState,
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
import { cn } from '@/lib/utils';

export interface WorkshopCalculatorProps {
  className?: string;
  state?: CalculatorState;
  onStateChange?: React.Dispatch<React.SetStateAction<CalculatorState>>;
  onClose?: () => void;
  onDragPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export default function WorkshopCalculator({
  className,
  state: controlledState,
  onStateChange,
  onClose,
  onDragPointerDown,
}: WorkshopCalculatorProps) {
  const [internalState, setInternalState] = useState<CalculatorState>(INITIAL_CALCULATOR_STATE);
  const state = controlledState ?? internalState;
  const setState = onStateChange ?? setInternalState;

  const [copied, setCopied] = useState(false);
  const headingId = useId();

  const handleCopy = async () => {
    const raw = state.error ? '' : state.display;
    if (!raw || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      setState((prev) => inputDigit(prev, e.key));
    } else if (e.key === '.' || e.key === ',') {
      e.preventDefault();
      setState((prev) => inputDecimal(prev));
    } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
      e.preventDefault();
      setState((prev) => chooseOperator(prev, e.key as CalculatorOperator));
    } else if (e.key === '%') {
      e.preventDefault();
      setState((prev) => applyPercentCalculator(prev));
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      setState((prev) => evaluateCalculator(prev));
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      setState((prev) => backspaceCalculator(prev));
    } else if (e.key === 'Delete') {
      e.preventDefault();
      setState((prev) => clearCalculator(prev));
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (onClose) {
        onClose();
      } else {
        setState((prev) => clearCalculator(prev));
      }
    }
  };

  const keyBase =
    'inline-flex h-11 sm:h-10 items-center justify-center rounded-[12px] text-[15px] font-semibold font-mono-num transition-colors duration-150 active:scale-[0.97] select-none';

  return (
    <section
      aria-labelledby={headingId}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={cn(
        'rounded-[20px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-4 popover-shadow focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]',
        className
      )}
    >
      <div
        onPointerDown={onDragPointerDown}
        className={cn(
          'flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)] select-none',
          onDragPointerDown && 'touch-none cursor-grab active:cursor-grabbing'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          {onDragPointerDown && (
            <GripHorizontal
              className="w-4 h-4 text-[var(--text-muted)] shrink-0"
              aria-hidden="true"
            />
          )}
          <div className="min-w-0">
            <h2 id={headingId} className="text-[14px] font-semibold text-[var(--text)] truncate">
              Kalkulator
            </h2>
            <p className="text-[11.5px] text-[var(--text-muted)] truncate">
              Tetap aktif saat pindah menu
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => void handleCopy()}
            disabled={Boolean(state.error)}
            aria-label="Salin angka hasil kalkulator"
            title="Salin angka hasil"
            className="touch-target-44 inline-flex h-7 items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 text-[11.5px] font-semibold text-[var(--text)] hover:brightness-95 transition-[filter] disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--status-green-ink)]" aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                <span>Salin</span>
              </>
            )}
          </button>

          {onClose && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onClose}
              aria-label="Tutup kalkulator"
              title="Tutup kalkulator"
              className="touch-target-44 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Tactile readout display */}
      <div
        aria-live="polite"
        className="mt-3 rounded-[14px] bg-[var(--surface)] px-3.5 py-3 text-right"
      >
        <div className="min-h-[16px] text-[12px] font-mono-num text-[var(--text-muted)] truncate">
          {state.expression || '\u00A0'}
        </div>
        <div
          className={cn(
            'mt-1 text-[26px] leading-tight font-bold font-mono-num tracking-tight truncate',
            state.error ? 'text-[var(--status-red-ink)] text-[15px]' : 'text-[var(--text)]'
          )}
        >
          {state.error ? state.error : formatCalculatorDisplay(state.display)}
        </div>
      </div>

      {/* 4x5 Calculator keypad */}
      <div className="mt-3 grid grid-cols-4 gap-2" role="group" aria-label="Tombol kalkulator">
        <button
          type="button"
          onClick={() => setState((prev) => clearCalculator(prev))}
          className={cn(
            keyBase,
            'bg-[var(--badge-orange-bg)] text-[var(--badge-orange-fg)] hover:brightness-95'
          )}
        >
          C
        </button>
        <button
          type="button"
          onClick={() => setState((prev) => backspaceCalculator(prev))}
          aria-label="Hapus satu digit"
          className={cn(
            keyBase,
            'bg-[var(--surface-muted)] text-[var(--text)] hover:brightness-95'
          )}
        >
          <Delete className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setState((prev) => applyPercentCalculator(prev))}
          aria-label="Persen"
          className={cn(
            keyBase,
            'bg-[var(--surface-muted)] text-[var(--text)] hover:brightness-95'
          )}
        >
          %
        </button>
        <button
          type="button"
          onClick={() => setState((prev) => chooseOperator(prev, '/'))}
          aria-label="Bagi"
          aria-pressed={state.operator === '/'}
          className={cn(
            keyBase,
            state.operator === '/'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'bg-[var(--surface-muted)] text-[var(--text)] hover:brightness-95'
          )}
        >
          ÷
        </button>

        {(['7', '8', '9'] as const).map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => setState((prev) => inputDigit(prev, digit))}
            className={cn(
              keyBase,
              'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]'
            )}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setState((prev) => chooseOperator(prev, '*'))}
          aria-label="Kali"
          aria-pressed={state.operator === '*'}
          className={cn(
            keyBase,
            state.operator === '*'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'bg-[var(--surface-muted)] text-[var(--text)] hover:brightness-95'
          )}
        >
          ×
        </button>

        {(['4', '5', '6'] as const).map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => setState((prev) => inputDigit(prev, digit))}
            className={cn(
              keyBase,
              'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]'
            )}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setState((prev) => chooseOperator(prev, '-'))}
          aria-label="Kurang"
          aria-pressed={state.operator === '-'}
          className={cn(
            keyBase,
            state.operator === '-'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'bg-[var(--surface-muted)] text-[var(--text)] hover:brightness-95'
          )}
        >
          −
        </button>

        {(['1', '2', '3'] as const).map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => setState((prev) => inputDigit(prev, digit))}
            className={cn(
              keyBase,
              'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]'
            )}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setState((prev) => chooseOperator(prev, '+'))}
          aria-label="Tambah"
          aria-pressed={state.operator === '+'}
          className={cn(
            keyBase,
            state.operator === '+'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'bg-[var(--surface-muted)] text-[var(--text)] hover:brightness-95'
          )}
        >
          +
        </button>

        <button
          type="button"
          onClick={() => setState((prev) => toggleSignCalculator(prev))}
          aria-label="Ubah tanda positif atau negatif"
          className={cn(
            keyBase,
            'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]'
          )}
        >
          ±
        </button>
        <button
          type="button"
          onClick={() => setState((prev) => inputDigit(prev, '0'))}
          className={cn(
            keyBase,
            'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]'
          )}
        >
          0
        </button>
        <button
          type="button"
          onClick={() => setState((prev) => inputDecimal(prev))}
          aria-label="Desimal"
          className={cn(
            keyBase,
            'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]'
          )}
        >
          ,
        </button>
        <button
          type="button"
          onClick={() => setState((prev) => evaluateCalculator(prev))}
          aria-label="Hitung hasil"
          className={cn(
            keyBase,
            'bg-[var(--accent)] text-[var(--accent-fg)] font-bold hover:bg-[var(--accent-hover)]'
          )}
        >
          =
        </button>
      </div>

      {/* Session calculation history */}
      {state.history.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-[var(--border)]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11.5px] font-medium text-[var(--text-muted)]">
              Riwayat hitungan
            </span>
            <button
              type="button"
              onClick={() => setState((prev) => clearCalculator(prev, false))}
              className="inline-flex items-center gap-1 text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Bersihkan</span>
            </button>
          </div>
          <ul className="space-y-1">
            {state.history.slice(0, 3).map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setState((prev) => loadCalculatorValue(prev, item.result))}
                  className="w-full flex items-center justify-between gap-2 rounded-[10px] px-2.5 py-1 text-[12px] font-mono-num hover:bg-[var(--surface-muted)] transition-colors text-left"
                >
                  <span className="text-[var(--text-muted)] truncate">{item.expression}</span>
                  <span className="font-semibold text-[var(--text)] shrink-0">
                    = {formatCalculatorDisplay(item.result)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
