'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CalculatorState, INITIAL_CALCULATOR_STATE } from '@/lib/calculator';
import { useWorkspaceTools } from '@/context/WorkspaceToolsContext';
import WorkshopCalculator from '@/components/products/WorkshopCalculator';

export default function FloatingCalculator() {
  const { isCalculatorOpen, closeCalculator } = useWorkspaceTools();
  const [calcState, setCalcState] = useState<CalculatorState>(INITIAL_CALCULATOR_STATE);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const clampPosition = useCallback((x: number, y: number) => {
    const rect = panelRef.current?.getBoundingClientRect();
    const width = rect?.width ?? 312;
    const height = rect?.height ?? 420;
    const maxX = Math.max(12, window.innerWidth - width - 12);
    const maxY = Math.max(12, window.innerHeight - height - 12);
    return {
      x: Math.min(maxX, Math.max(12, x)),
      y: Math.min(maxY, Math.max(12, y)),
    };
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      const nextX = dragRef.current.originX + (e.clientX - dragRef.current.startX);
      const nextY = dragRef.current.originY + (e.clientY - dragRef.current.startY);
      setPosition(clampPosition(nextX, nextY));
    };

    const handlePointerStop = () => {
      dragRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerStop);
    window.addEventListener('pointercancel', handlePointerStop);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerStop);
      window.removeEventListener('pointercancel', handlePointerStop);
    };
  }, [isDragging, clampPosition]);

  useEffect(() => {
    if (!isCalculatorOpen || !position) return;

    const handleResize = () => {
      setPosition((prev) => (prev ? clampPosition(prev.x, prev.y) : null));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isCalculatorOpen, position, clampPosition]);

  if (!isCalculatorOpen) {
    return null;
  }

  const handleDragPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
    };
    setIsDragging(true);
  };

  return (
    <div
      ref={panelRef}
      role="region"
      aria-label="Kalkulator mengambang"
      style={
        position
          ? {
              left: `${position.x}px`,
              top: `${position.y}px`,
              right: 'auto',
              bottom: 'auto',
            }
          : undefined
      }
      className="fixed bottom-[calc(72px+env(safe-area-inset-bottom))] right-4 md:bottom-6 md:right-6 z-[70] w-[312px] max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-140px)] overflow-y-auto md:max-h-none md:overflow-visible rounded-[20px]"
    >
      <WorkshopCalculator
        state={calcState}
        onStateChange={setCalcState}
        onClose={closeCalculator}
        onDragPointerDown={handleDragPointerDown}
      />
    </div>
  );
}
