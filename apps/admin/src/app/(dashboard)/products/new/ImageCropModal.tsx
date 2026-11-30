'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Button, Badge } from '@fisherytrade/ui';
import { CheckIcon, CloseIcon } from '@fisherytrade/ui/icons';

interface ImageCropModalProps {
  isOpen: boolean;
  imageUrl: string;
  onClose: () => void;
  onApplyCrop: (newCroppedUrl: string) => void;
  uploadEndpoint?: string;
  title?: string;
}

interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

type DragMode = 'move' | 'tl' | 'tr' | 'bl' | 'br' | null;

const ASPECT_RATIO = 4 / 3; // Rasio layout katalog produk standar (4:3)
const MIN_BOX_WIDTH = 80;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export function ImageCropModal({
  isOpen,
  imageUrl,
  onClose,
  onApplyCrop,
  uploadEndpoint = '/api/upload-product',
  title = 'Sesuaikan Potongan Foto Produk',
}: ImageCropModalProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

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
    box: CropBox;
  } | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Kunci scroll halaman belakang saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    cropBoxRef.current = cropBox;
  }, [cropBox]);

  useEffect(() => {
    maxBoxRef.current = maxBoxSize;
  }, [maxBoxSize]);

  useEffect(() => {
    boxScaleRef.current = boxScale;
  }, [boxScale]);

  /**
   * Hitung kotak 4:3 terbesar yang muat di area foto, lalu terapkan skala slider.
   * Posisi baru mengikuti titik tengah kotak sebelumnya agar tidak "melompat".
   */
  const fitCropBox = useCallback(
    (width: number, height: number, scale: number, reset = false) => {
      if (width <= 0 || height <= 0) return;

      let maxW = width;
      let maxH = maxW / ASPECT_RATIO;

      if (maxH > height) {
        maxH = height;
        maxW = maxH * ASPECT_RATIO;
      }

      maxBoxRef.current = { w: maxW, h: maxH };
      setMaxBoxSize({ w: maxW, h: maxH });

      const nextW = Math.round(maxW * scale);
      const nextH = Math.round(nextW / ASPECT_RATIO);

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
    []
  );

  /** Baca ukuran area foto yang benar-benar dirender, lalu sesuaikan crop box. */
  const syncStage = useCallback(
    (reset = false) => {
      const img = imgRef.current;
      if (!img) return;

      // Gunakan clientWidth & clientHeight: layout CSS pixel murni, tidak terdistorsi browser zoom
      const w = img.clientWidth || img.offsetWidth;
      const h = img.clientHeight || img.offsetHeight;
      if (w <= 0 || h <= 0) return;

      const nextSize = { width: w, height: h };
      stageSizeRef.current = nextSize;
      setStageSize(nextSize);

      fitCropBox(w, h, boxScaleRef.current, reset);
    },
    [fitCropBox]
  );

  const handleImageLoaded = (event: React.SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
    // Tunggu satu frame agar layout max-h/max-w sudah final sebelum diukur.
    requestAnimationFrame(() => syncStage(true));
  };

  // Reset saat modal dibuka / foto berganti.
  useEffect(() => {
    if (!isOpen) return;

    setBoxScale(1);
    boxScaleRef.current = 1;
    setCropBox({ x: 0, y: 0, w: 0, h: 0 });
    cropBoxRef.current = { x: 0, y: 0, w: 0, h: 0 };
    setStageSize({ width: 0, height: 0 });
    stageSizeRef.current = { width: 0, height: 0 };

    // Foto dari cache bisa tidak memicu onLoad lagi.
    const timer = window.setTimeout(() => syncStage(true), 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, imageUrl, syncStage]);

  // Ukuran area foto bisa berubah (resize window, scrollbar, dsb).
  useEffect(() => {
    if (!isOpen) return;
    const img = imgRef.current;
    if (!img || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => syncStage(false));
    observer.observe(img);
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

      // Normalisasikan delta kursor terhadap zoom dokumen (jika CSS zoom aktif)
      const zoom = (typeof document !== 'undefined' && parseFloat(getComputedStyle(document.body).zoom)) || 1;
      const deltaX = (event.clientX - drag.pointerX) / zoom;
      const deltaY = (event.clientY - drag.pointerY) / zoom;
      const base = drag.box;

      let next: CropBox;

      if (drag.mode === 'move') {
        next = {
          x: clamp(base.x + deltaX, 0, width - base.w),
          y: clamp(base.y + deltaY, 0, height - base.h),
          w: base.w,
          h: base.h,
        };
      } else {
        // Resize dengan rasio 4:3 tetap, tiap sudut dibatasi tepi area foto.
        let w = base.w;

        if (drag.mode === 'br') {
          const maxW = Math.min(width - base.x, (height - base.y) * ASPECT_RATIO);
          w = clamp(base.w + deltaX, MIN_BOX_WIDTH, maxW);
          next = { x: base.x, y: base.y, w, h: w / ASPECT_RATIO };
        } else if (drag.mode === 'bl') {
          const right = base.x + base.w;
          const maxW = Math.min(right, (height - base.y) * ASPECT_RATIO);
          w = clamp(base.w - deltaX, MIN_BOX_WIDTH, maxW);
          next = { x: right - w, y: base.y, w, h: w / ASPECT_RATIO };
        } else if (drag.mode === 'tr') {
          const bottom = base.y + base.h;
          const maxW = Math.min(width - base.x, bottom * ASPECT_RATIO);
          w = clamp(base.w + deltaX, MIN_BOX_WIDTH, maxW);
          const h = w / ASPECT_RATIO;
          next = { x: base.x, y: bottom - h, w, h };
        } else {
          const right = base.x + base.w;
          const bottom = base.y + base.h;
          const maxW = Math.min(right, bottom * ASPECT_RATIO);
          w = clamp(base.w - deltaX, MIN_BOX_WIDTH, maxW);
          const h = w / ASPECT_RATIO;
          next = { x: right - w, y: bottom - h, w, h };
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
  }, [isDragging]);

  // Apply Crop & Save to server
  const handleSaveCrop = async () => {
    const img = imgRef.current;
    const stage = stageSizeRef.current;
    const box = cropBoxRef.current;

    if (!img || stage.width <= 0 || naturalSize.width <= 0 || box.w <= 0) return;

    setIsProcessing(true);
    setError(null);

    try {
      // Rasio antara resolusi asli dan ukuran tampilan area foto
      const scaleX = naturalSize.width / stage.width;
      const scaleY = naturalSize.height / stage.height;

      const sx = Math.round(box.x * scaleX);
      const sy = Math.round(box.y * scaleY);
      const sw = Math.round(box.w * scaleX);
      const sh = Math.round(box.h * scaleY);

      // Output high-resolution 4:3 catalog standard (1200x900)
      const outWidth = 1200;
      const outHeight = 900;

      const canvas = document.createElement('canvas');
      canvas.width = outWidth;
      canvas.height = outHeight;
      const ctx = canvas.getContext('2d');

      if (!ctx) throw new Error('Gagal menginisialisasi canvas untuk crop.');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Draw solely the selected crop region
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outWidth, outHeight);

      // Convert to webp blob
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/webp', 0.92);
      });

      if (!blob) throw new Error('Gagal mengekspor hasil crop gambar.');

      const file = new File([blob], `crop-${Date.now().toString(36)}.webp`, {
        type: 'image/webp',
      });

      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(uploadEndpoint, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.url) {
        throw new Error(data.error || 'Gagal menyimpan hasil crop ke server.');
      }

      onApplyCrop(data.url);
      onClose();
    } catch (err: any) {
      console.error('Crop error:', err);
      setError(err?.message || 'Terjadi kesalahan saat memproses crop foto.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen || !mounted) return null;

  const hasBox = cropBox.w > 0 && cropBox.h > 0;
  const maskClass = 'absolute bg-slate-950/60 backdrop-blur-[2px] pointer-events-none';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--ocean-600)]" />
            <h3 className="text-sm font-bold text-slate-900">
              {title}
            </h3>
            <Badge variant="outline" className="text-[10px] bg-white border-slate-200 text-slate-600 font-semibold ml-1">
              Rasio Layout 4:3
            </Badge>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs">
              {error}
            </div>
          )}

          {/* Interactive Workspace: Image & Constrained Crop Box */}
          <div className="flex items-center justify-center bg-slate-950 rounded-xl p-4 select-none overflow-hidden relative min-h-[300px] max-h-[460px]">
            <div
              ref={stageRef}
              className="relative overflow-hidden rounded-sm shadow-2xl leading-none inline-block w-fit h-fit"
              style={{
                width: stageSize.width > 0 ? `${stageSize.width}px` : undefined,
                height: stageSize.height > 0 ? `${stageSize.height}px` : undefined,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Foto Komoditas"
                crossOrigin="anonymous"
                draggable={false}
                onLoad={handleImageLoaded}
                className="block max-h-[360px] max-w-full select-none pointer-events-none"
              />

              {hasBox && (
                <>
                  {/* Mask per sisi: menjamin sisi atas ikut ter-blur/dim */}
                  <div className={maskClass} style={{ left: 0, top: 0, right: 0, height: cropBox.y }} />
                  <div
                    className={maskClass}
                    style={{ left: 0, top: cropBox.y + cropBox.h, right: 0, bottom: 0 }}
                  />
                  <div
                    className={maskClass}
                    style={{ left: 0, top: cropBox.y, width: cropBox.x, height: cropBox.h }}
                  />
                  <div
                    className={maskClass}
                    style={{ left: cropBox.x + cropBox.w, top: cropBox.y, right: 0, height: cropBox.h }}
                  />

                  {/* Constrained 4:3 Crop Box Selection */}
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
                    {/* Rule of Thirds Grid Lines */}
                    <div className="w-full h-full pointer-events-none relative">
                      <div className="absolute top-0 bottom-0 left-1/3 w-px bg-white/40" />
                      <div className="absolute top-0 bottom-0 left-2/3 w-px bg-white/40" />
                      <div className="absolute left-0 right-0 top-1/3 h-px bg-white/40" />
                      <div className="absolute left-0 right-0 top-2/3 h-px bg-white/40" />
                    </div>

                    {/* Corner Handles for resizing */}
                    <div
                      onPointerDown={(event) => startDrag(event, 'tl')}
                      className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs cursor-nwse-resize z-30 touch-none"
                    />
                    <div
                      onPointerDown={(event) => startDrag(event, 'tr')}
                      className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs cursor-nesw-resize z-30 touch-none"
                    />
                    <div
                      onPointerDown={(event) => startDrag(event, 'bl')}
                      className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs cursor-nesw-resize z-30 touch-none"
                    />
                    <div
                      onPointerDown={(event) => startDrag(event, 'br')}
                      className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs cursor-nwse-resize z-30 touch-none"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 text-center">
            Geser kotak biru untuk memosisikan potongan. Sisi kotak terkunci di dalam area foto.
          </div>

          {/* Controls: Size Adjustment & Centering */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-700">
                <span className="font-semibold text-[11px]">Ukuran Bidang Potong</span>
                <span className="font-mono text-[11px] text-slate-500">
                  {Math.round(boxScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.3"
                max="1.0"
                step="0.05"
                value={boxScale}
                onChange={(e) => handleScaleChange(parseFloat(e.target.value))}
                className="w-full accent-[var(--ocean-600)] h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2 justify-end shrink-0 pt-1 sm:pt-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setBoxScale(1);
                  boxScaleRef.current = 1;
                  const { width, height } = stageSizeRef.current;
                  fitCropBox(width, height, 1, true);
                }}
                className="text-xs h-8 px-3 border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                Penuh (Maksimal)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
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
                className="text-xs h-8 px-3 border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                Ratakan Tengah
              </Button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isProcessing}
            className="text-xs h-10 px-4 border-slate-200 text-slate-700 hover:bg-slate-100"
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={handleSaveCrop}
            disabled={isProcessing || !hasBox}
            className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold h-10 px-5 gap-2 shadow-sm"
          >
            {isProcessing ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Menyimpan Potongan...</span>
              </>
            ) : (
              <>
                <CheckIcon size={16} />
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
