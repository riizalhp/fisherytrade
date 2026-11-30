'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Button, Badge } from '@fisherytrade/ui';
import { CheckIcon, CloseIcon } from '@fisherytrade/ui/icons';

interface BannerCropModalProps {
  isOpen: boolean;
  imageUrl: string;
  onClose: () => void;
  onApplyCrop: (result: { blob: Blob; previewUrl: string }) => void;
  aspectRatio?: number;
  outputWidth?: number;
  outputHeight?: number;
  ratioLabel?: string;
  title?: string;
}

interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

type DragMode = 'move' | 'tl' | 'tr' | 'bl' | 'br' | null;

const DEFAULT_ASPECT_RATIO = 16 / 9;
const MIN_BOX_WIDTH = 96;
const DEFAULT_OUTPUT_WIDTH = 1600;
const DEFAULT_OUTPUT_HEIGHT = 900;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function getZoomScale(el: HTMLElement | null): number {
  if (!el || el.clientWidth <= 0) return 1;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 ? rect.width / el.clientWidth : 1;
}

export function BannerCropModal({
  isOpen,
  imageUrl,
  onClose,
  onApplyCrop,
  aspectRatio = DEFAULT_ASPECT_RATIO,
  outputWidth = DEFAULT_OUTPUT_WIDTH,
  outputHeight = DEFAULT_OUTPUT_HEIGHT,
  ratioLabel = '16:9',
  title = 'Crop Gambar Banner',
}: BannerCropModalProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [mounted, setMounted] = useState(false);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const stageSizeRef = useRef(stageSize);
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });

  const [cropBox, setCropBox] = useState<CropBox>({ x: 0, y: 0, w: 0, h: 0 });
  const cropBoxRef = useRef(cropBox);
  const [maxBoxSize, setMaxBoxSize] = useState({ w: 0, h: 0 });
  const maxBoxRef = useRef(maxBoxSize);

  const [boxScale, setBoxScale] = useState(1);
  const boxScaleRef = useRef(1);

  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    mode: DragMode;
    pointerX: number;
    pointerY: number;
    zoomScale: number;
    box: CropBox;
  } | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    cropBoxRef.current = cropBox;
  }, [cropBox]);

  useEffect(() => {
    maxBoxRef.current = maxBoxSize;
  }, [maxBoxSize]);

  useEffect(() => {
    boxScaleRef.current = boxScale;
  }, [boxScale]);

  const fitCropBox = useCallback(
    (width: number, height: number, scale: number, reset = false) => {
      if (width <= 0 || height <= 0) return;

      let maxW = width;
      let maxH = maxW / aspectRatio;

      if (maxH > height) {
        maxH = height;
        maxW = maxH * aspectRatio;
      }

      maxBoxRef.current = { w: maxW, h: maxH };
      setMaxBoxSize({ w: maxW, h: maxH });

      const nextW = Math.round(maxW * scale);
      const nextH = Math.round(nextW / aspectRatio);

      const prev = cropBoxRef.current;
      const centerX = reset || prev.w === 0 ? width / 2 : prev.x + prev.w / 2;
      const centerY = reset || prev.w === 0 ? height / 2 : prev.y + prev.h / 2;

      const nextBox: CropBox = {
        x: Math.round(clamp(centerX - nextW / 2, 0, width - nextW)),
        y: Math.round(clamp(centerY - nextH / 2, 0, height - nextH)),
        w: nextW,
        h: nextH,
      };

      cropBoxRef.current = nextBox;
      setCropBox(nextBox);
    },
    [aspectRatio]
  );

  const syncStage = useCallback(
    (reset = false) => {
      const el = stageRef.current;
      if (!el) return;

      const width = el.clientWidth;
      const height = el.clientHeight;
      if (width <= 0 || height <= 0) return;

      const nextSize = { width, height };
      stageSizeRef.current = nextSize;
      setStageSize(nextSize);

      fitCropBox(width, height, boxScaleRef.current, reset);
    },
    [fitCropBox]
  );

  const handleImageLoaded = (event: React.SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
    requestAnimationFrame(() => syncStage(true));
  };

  useEffect(() => {
    if (!isOpen) return;

    setError(null);
    setBoxScale(1);
    boxScaleRef.current = 1;
    setCropBox({ x: 0, y: 0, w: 0, h: 0 });
    cropBoxRef.current = { x: 0, y: 0, w: 0, h: 0 };
    setStageSize({ width: 0, height: 0 });
    stageSizeRef.current = { width: 0, height: 0 };

    const timer = window.setTimeout(() => syncStage(true), 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, imageUrl, syncStage]);

  useEffect(() => {
    if (!isOpen) return;
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => syncStage(false));
    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen, syncStage]);

  const handleScaleChange = (scale: number) => {
    setBoxScale(scale);
    boxScaleRef.current = scale;
    const { width, height } = stageSizeRef.current;
    fitCropBox(width, height, scale);
  };

  const startDrag = (event: React.PointerEvent, mode: DragMode) => {
    if (cropBoxRef.current.w <= 0) return;
    event.preventDefault();
    event.stopPropagation();

    dragRef.current = {
      mode,
      pointerX: event.clientX,
      pointerY: event.clientY,
      zoomScale: getZoomScale(stageRef.current),
      box: { ...cropBoxRef.current },
    };
    setIsDragging(true);
  };

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      const { width, height } = stageSizeRef.current;
      if (!drag || !drag.mode || width <= 0 || height <= 0) return;

      const scale = drag.zoomScale || 1;
      const deltaX = (event.clientX - drag.pointerX) / scale;
      const deltaY = (event.clientY - drag.pointerY) / scale;
      const base = drag.box;

      let next: CropBox;

      if (drag.mode === 'move') {
        next = {
          x: Math.round(clamp(base.x + deltaX, 0, width - base.w)),
          y: Math.round(clamp(base.y + deltaY, 0, height - base.h)),
          w: base.w,
          h: base.h,
        };
      } else {
        let w = base.w;

        if (drag.mode === 'br') {
          const maxW = Math.min(width - base.x, (height - base.y) * aspectRatio);
          w = clamp(base.w + deltaX, MIN_BOX_WIDTH, maxW);
          next = { x: base.x, y: base.y, w: Math.round(w), h: Math.round(w / aspectRatio) };
        } else if (drag.mode === 'bl') {
          const right = base.x + base.w;
          const maxW = Math.min(right, (height - base.y) * aspectRatio);
          w = clamp(base.w - deltaX, MIN_BOX_WIDTH, maxW);
          const roundW = Math.round(w);
          next = { x: Math.round(right - roundW), y: base.y, w: roundW, h: Math.round(roundW / aspectRatio) };
        } else if (drag.mode === 'tr') {
          const bottom = base.y + base.h;
          const maxW = Math.min(width - base.x, bottom * aspectRatio);
          w = clamp(base.w + deltaX, MIN_BOX_WIDTH, maxW);
          const roundW = Math.round(w);
          const roundH = Math.round(roundW / aspectRatio);
          next = { x: base.x, y: Math.round(bottom - roundH), w: roundW, h: roundH };
        } else {
          const right = base.x + base.w;
          const bottom = base.y + base.h;
          const maxW = Math.min(right, bottom * aspectRatio);
          w = clamp(base.w - deltaX, MIN_BOX_WIDTH, maxW);
          const roundW = Math.round(w);
          const roundH = Math.round(roundW / aspectRatio);
          next = {
            x: Math.round(right - roundW),
            y: Math.round(bottom - roundH),
            w: roundW,
            h: roundH,
          };
        }

        if (maxBoxRef.current.w > 0) {
          const nextScale = clamp(next.w / maxBoxRef.current.w, 0.3, 1);
          boxScaleRef.current = nextScale;
          setBoxScale(nextScale);
        }
      }

      cropBoxRef.current = next;
      setCropBox(next);
    };

    const handlePointerUp = () => {
      dragRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging, aspectRatio]);

  const handleApply = async () => {
    const img = imgRef.current;
    const stage = stageSizeRef.current;
    const box = cropBoxRef.current;

    if (!img || stage.width <= 0 || naturalSize.width <= 0 || box.w <= 0) return;

    setIsProcessing(true);
    setError(null);

    try {
      const scaleX = naturalSize.width / stage.width;
      const scaleY = naturalSize.height / stage.height;

      const sx = Math.round(box.x * scaleX);
      const sy = Math.round(box.y * scaleY);
      const sw = Math.round(box.w * scaleX);
      const sh = Math.round(box.h * scaleY);

      const canvas = document.createElement('canvas');
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const ctx = canvas.getContext('2d');

      if (!ctx) throw new Error('Gagal menginisialisasi canvas crop.');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outputWidth, outputHeight);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/webp', 0.94);
      });

      if (!blob) throw new Error('Gagal memproses hasil crop gambar.');

      const previewUrl = URL.createObjectURL(blob);
      onApplyCrop({ blob, previewUrl });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Terjadi kesalahan saat memproses potongan banner.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen || !mounted) return null;

  const hasBox = cropBox.w > 0 && cropBox.h > 0 && stageSize.width > 0 && stageSize.height > 0;
  const maskStyle: React.CSSProperties = {
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    backdropFilter: 'blur(3px)',
    WebkitBackdropFilter: 'blur(3px)',
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="banner-crop-modal-title"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
      }}
      className="flex items-center justify-center p-3 sm:p-4 bg-slate-950/75"
    >
      <div className="bg-white rounded-[10px] shadow-2xl border border-slate-200 max-w-2xl w-full flex flex-col overflow-hidden">
        {/* Compact Header */}
        <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50 shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <h3 id="banner-crop-modal-title" className="text-sm font-bold text-slate-900">
              {title}
            </h3>
            <Badge
              variant="outline"
              className="text-[11px] bg-white border-slate-200 text-slate-700 font-mono font-semibold"
            >
              {ratioLabel} · {outputWidth}×{outputHeight}
            </Badge>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal crop"
            className="h-10 w-10 flex items-center justify-center rounded-[10px] text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors shrink-0 cursor-pointer"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Body (Sized to fit viewport without inner scrolling) */}
        <div className="p-3 sm:p-4 space-y-2.5">
          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-[10px] text-xs">
              {error}
            </div>
          )}

          {/* Constrained Crop Stage */}
          <div className="flex items-center justify-center bg-slate-950 rounded-[10px] p-2.5 sm:p-3 select-none overflow-hidden relative">
            <div ref={stageRef} className="relative overflow-hidden rounded-sm shadow-xl leading-none">
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Gambar untuk di-crop"
                crossOrigin="anonymous"
                draggable={false}
                onLoad={handleImageLoaded}
                className="block max-h-[min(46vh,340px)] max-w-full select-none pointer-events-none"
              />

              {hasBox && (
                <>
                  {/* Top Mask */}
                  {cropBox.y > 0 && (
                    <div
                      className="absolute z-10 pointer-events-none"
                      style={{
                        ...maskStyle,
                        left: 0,
                        top: 0,
                        width: stageSize.width,
                        height: cropBox.y,
                      }}
                    />
                  )}
                  {/* Bottom Mask */}
                  {cropBox.y + cropBox.h < stageSize.height && (
                    <div
                      className="absolute z-10 pointer-events-none"
                      style={{
                        ...maskStyle,
                        left: 0,
                        top: cropBox.y + cropBox.h,
                        width: stageSize.width,
                        height: Math.max(0, stageSize.height - (cropBox.y + cropBox.h)),
                      }}
                    />
                  )}
                  {/* Left Mask */}
                  {cropBox.x > 0 && (
                    <div
                      className="absolute z-10 pointer-events-none"
                      style={{
                        ...maskStyle,
                        left: 0,
                        top: cropBox.y,
                        width: cropBox.x,
                        height: cropBox.h,
                      }}
                    />
                  )}
                  {/* Right Mask */}
                  {cropBox.x + cropBox.w < stageSize.width && (
                    <div
                      className="absolute z-10 pointer-events-none"
                      style={{
                        ...maskStyle,
                        left: cropBox.x + cropBox.w,
                        top: cropBox.y,
                        width: Math.max(0, stageSize.width - (cropBox.x + cropBox.w)),
                        height: cropBox.h,
                      }}
                    />
                  )}

                  {/* Locked 16:9 Selection Box */}
                  <div
                    onPointerDown={(event) => startDrag(event, 'move')}
                    style={{
                      left: `${cropBox.x}px`,
                      top: `${cropBox.y}px`,
                      width: `${cropBox.w}px`,
                      height: `${cropBox.h}px`,
                    }}
                    className="absolute border-2 border-cyan-400 cursor-move z-20 touch-none"
                  >
                    <div className="w-full h-full pointer-events-none relative">
                      <div className="absolute top-0 bottom-0 left-1/3 w-px bg-white/40" />
                      <div className="absolute top-0 bottom-0 left-2/3 w-px bg-white/40" />
                      <div className="absolute left-0 right-0 top-1/3 h-px bg-white/40" />
                      <div className="absolute left-0 right-0 top-2/3 h-px bg-white/40" />
                    </div>

                    <div
                      onPointerDown={(event) => startDrag(event, 'tl')}
                      className="absolute -top-2 -left-2 w-4 h-4 bg-white border-2 border-cyan-500 rounded-xs cursor-nwse-resize z-30 touch-none"
                    />
                    <div
                      onPointerDown={(event) => startDrag(event, 'tr')}
                      className="absolute -top-2 -right-2 w-4 h-4 bg-white border-2 border-cyan-500 rounded-xs cursor-nesw-resize z-30 touch-none"
                    />
                    <div
                      onPointerDown={(event) => startDrag(event, 'bl')}
                      className="absolute -bottom-2 -left-2 w-4 h-4 bg-white border-2 border-cyan-500 rounded-xs cursor-nesw-resize z-30 touch-none"
                    />
                    <div
                      onPointerDown={(event) => startDrag(event, 'br')}
                      className="absolute -bottom-2 -right-2 w-4 h-4 bg-white border-2 border-cyan-500 rounded-xs cursor-nwse-resize z-30 touch-none"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-600 text-center">
            Geser kotak biru atau tarik sudut untuk memilih area potong {ratioLabel}.
          </p>

          {/* Compact Single-Row Controls */}
          <div className="p-2.5 bg-slate-50 rounded-[10px] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <span className="text-xs font-semibold text-slate-700 shrink-0">Area Potong</span>
              <input
                type="range"
                min="0.3"
                max="1.0"
                step="0.05"
                value={boxScale}
                onChange={(e) => handleScaleChange(parseFloat(e.target.value))}
                aria-label="Ukuran area potong"
                className="w-full accent-[var(--ocean-600)] h-2 bg-slate-200 rounded-lg cursor-pointer"
              />
              <span className="font-mono text-xs font-semibold text-slate-700 shrink-0 w-9 text-right">
                {Math.round(boxScale * 100)}%
              </span>
            </div>

            <div className="flex items-center gap-2 justify-end shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setBoxScale(1);
                  boxScaleRef.current = 1;
                  const { width, height } = stageSizeRef.current;
                  fitCropBox(width, height, 1, true);
                }}
                className="min-h-[40px] sm:min-h-[34px] text-xs px-3 border-slate-200 text-slate-700 hover:bg-slate-100 rounded-[10px]"
              >
                Maksimal
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const { width, height } = stageSizeRef.current;
                  const current = cropBoxRef.current;
                  if (current.w <= 0) return;
                  const next = {
                    ...current,
                    x: Math.round(clamp((width - current.w) / 2, 0, width - current.w)),
                    y: Math.round(clamp((height - current.h) / 2, 0, height - current.h)),
                  };
                  cropBoxRef.current = next;
                  setCropBox(next);
                }}
                className="min-h-[40px] sm:min-h-[34px] text-xs px-3 border-slate-200 text-slate-700 hover:bg-slate-100 rounded-[10px]"
              >
                Ratakan Tengah
              </Button>
            </div>
          </div>
        </div>

        {/* Compact Footer */}
        <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isProcessing}
            className="min-h-[40px] text-xs px-4 border-slate-200 text-slate-700 hover:bg-slate-100 rounded-[10px]"
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={handleApply}
            disabled={isProcessing || !hasBox}
            className="min-h-[40px] bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-semibold px-4 gap-2 rounded-[10px]"
          >
            {isProcessing ? (
              <span>Memproses Crop...</span>
            ) : (
              <>
                <CheckIcon size={16} className="shrink-0" />
                <span>Terapkan Hasil Crop</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
