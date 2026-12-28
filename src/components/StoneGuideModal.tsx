import { type ReactNode, useEffect } from 'react';
import { Play, X } from 'lucide-react';
import { GameMode } from '../game/types';

interface StoneGuideModalProps {
  open: boolean;
  pendingMode: GameMode | null;
  hideAuto: boolean;
  brandLogo: ReactNode;
  onToggleHideAuto: (next: boolean) => void;
  onConfirm: () => void;
  onClose: () => void;
}

function CornerStoneCluster({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 72"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      {/* Layered mossy temple boulders */}
      <path
        d="M6,56 Q4,26 28,18 Q54,10 66,30 Q74,48 54,60 Q28,68 6,56 Z"
        fill="#7f7361"
        stroke="#322920"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M14,34 Q24,20 46,20 Q56,22 60,32 Q42,27 24,36 Z"
        fill="#a3957d"
      />
      {/* Moss cap clinging to boulder */}
      <path
        d="M16,28 Q26,13 44,15 Q55,17 58,26 Q47,29 38,24 Q28,31 16,28 Z"
        fill="#4eb838"
        stroke="#1e4e18"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Smaller companion stone */}
      <path
        d="M46,56 Q46,38 64,36 Q82,36 82,54 Q78,66 60,66 Q48,65 46,56 Z"
        fill="#6b6050"
        stroke="#322920"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M53,46 Q62,39 74,43" fill="none" stroke="#a69780" strokeWidth="2.5" strokeLinecap="round" />
      {/* Tiny sunlit pebble */}
      <ellipse cx="26" cy="58" rx="9" ry="6" fill="#9a8d77" stroke="#322920" strokeWidth="2.4" />
    </svg>
  );
}

function StepIconAim() {
  return (
    <svg viewBox="0 0 56 44" className="w-12 h-9 shrink-0" aria-hidden="true">
      {/* Curved aim track hint */}
      <line x1="12" y1="34" x2="36" y2="14" stroke="#fde047" strokeWidth="2.6" strokeDasharray="4 3" strokeLinecap="round" />
      <polygon points="40,11 31,13 37,20" fill="#fde047" stroke="#5c2d06" strokeWidth="1.2" />
      {/* Launched marble */}
      <circle cx="12" cy="34" r="7.5" fill="#0b63e5" stroke="#fef3c7" strokeWidth="1.8" />
      <circle cx="9.8" cy="31.8" r="2.2" fill="#93c5fd" />
      {/* Track marbles */}
      <circle cx="43" cy="10" r="6.5" fill="#e01616" stroke="#2c1d12" strokeWidth="1.8" />
      <circle cx="41.2" cy="8.2" r="1.8" fill="#fca5a5" />
      <circle cx="49" cy="21" r="6.5" fill="#f5b301" stroke="#2c1d12" strokeWidth="1.8" />
      <circle cx="47.2" cy="19.2" r="1.8" fill="#fef08a" />
    </svg>
  );
}

function StepIconMatch() {
  return (
    <svg viewBox="0 0 56 44" className="w-12 h-9 shrink-0" aria-hidden="true">
      {/* Golden burst star */}
      <polygon
        points="28,2 32,12 43,10 35,19 42,29 31,26 28,37 25,26 14,29 21,19 13,10 24,12"
        fill="#fde047"
        stroke="#854806"
        strokeWidth="1.4"
        opacity="0.9"
      />
      <circle cx="15" cy="24" r="8" fill="#e01616" stroke="#fef3c7" strokeWidth="1.8" />
      <circle cx="12.5" cy="21.5" r="2.2" fill="#fecaca" />
      <circle cx="28" cy="22" r="8.5" fill="#e01616" stroke="#fef08a" strokeWidth="2" />
      <circle cx="25.5" cy="19.2" r="2.4" fill="#fecaca" />
      <circle cx="41" cy="24" r="8" fill="#e01616" stroke="#fef3c7" strokeWidth="1.8" />
      <circle cx="38.5" cy="21.5" r="2.2" fill="#fecaca" />
    </svg>
  );
}

function StepIconSwap() {
  return (
    <svg viewBox="0 0 56 44" className="w-12 h-9 shrink-0" aria-hidden="true">
      <path d="M18,12 Q28,4 38,12" fill="none" stroke="#fde047" strokeWidth="2.8" strokeLinecap="round" />
      <polygon points="41,14 34,13 38,7" fill="#fde047" />
      <path d="M38,32 Q28,40 18,32" fill="none" stroke="#fde047" strokeWidth="2.8" strokeLinecap="round" />
      <polygon points="15,30 22,31 18,37" fill="#fde047" />
      <circle cx="19" cy="22" r="8.5" fill="#0b63e5" stroke="#fef3c7" strokeWidth="1.8" />
      <circle cx="16.5" cy="19.5" r="2.2" fill="#bfdbfe" />
      <circle cx="37" cy="22" r="8.5" fill="#f5b301" stroke="#fef3c7" strokeWidth="1.8" />
      <circle cx="34.5" cy="19.5" r="2.2" fill="#fef08a" />
    </svg>
  );
}

function StepIconGoal({ isRescue }: { isRescue: boolean }) {
  if (isRescue) {
    return (
      <svg viewBox="0 0 56 44" className="w-12 h-9 shrink-0" aria-hidden="true">
        {/* Hanging rope */}
        <line x1="28" y1="2" x2="28" y2="14" stroke="#d49d46" strokeWidth="4" strokeLinecap="round" />
        {/* Cracked stone boulder */}
        <path
          d="M12,15 Q28,9 44,15 Q48,25 42,33 L14,33 Q8,25 12,15 Z"
          fill="#9aa0a6"
          stroke="#2c241d"
          strokeWidth="2.5"
        />
        <path d="M22,16 L26,23 L22,28" fill="none" stroke="#2c241d" strokeWidth="2" strokeLinecap="round" />
        {/* Knife blade tip */}
        <path d="M40,8 L52,5 L50,12 L38,11 Z" fill="#e2e8f0" stroke="#334155" strokeWidth="1.4" />
        {/* Wooden cage base hint */}
        <rect x="13" y="34" width="30" height="7" rx="1.5" fill="#9b5e28" stroke="#3b210e" strokeWidth="1.8" />
        <line x1="22" y1="34" x2="22" y2="41" stroke="#334155" strokeWidth="2" />
        <line x1="34" y1="34" x2="34" y2="41" stroke="#334155" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 56 44" className="w-12 h-9 shrink-0" aria-hidden="true">
      {/* Golden vortex temple pit */}
      <circle cx="28" cy="22" r="16" fill="#2c1f14" stroke="#e6b85c" strokeWidth="3.2" />
      <circle cx="28" cy="22" r="10" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="5 3" />
      <circle cx="28" cy="22" r="5" fill="#ef4444" stroke="#fef08a" strokeWidth="1.5" />
    </svg>
  );
}

export function StoneGuideModal({
  open,
  pendingMode,
  hideAuto,
  brandLogo,
  onToggleHideAuto,
  onConfirm,
  onClose,
}: StoneGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'Enter' && pendingMode) {
        e.preventDefault();
        e.stopPropagation();
        onConfirm();
      } else if (e.key === ' ') {
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, pendingMode, onConfirm, onClose]);

  if (!open) return null;

  const isRescue = (pendingMode ?? 'rescue') === 'rescue';
  const modeTitle =
    pendingMode === 'arcade'
      ? 'Mode Klasik'
      : pendingMode === 'gauntlet'
        ? 'Mode Tantangan'
        : 'Mode Penyelamatan';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/62 p-3 sm:p-5 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[430px] max-h-[92dvh] flex flex-col">
        {/* Mossy carved stone boulders hugging outer four corners */}
        <CornerStoneCluster className="absolute -top-5 -left-4 w-16 sm:w-20 h-auto z-20 drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]" />
        <CornerStoneCluster className="absolute -top-5 -right-4 w-16 sm:w-20 h-auto z-20 -scale-x-100 drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]" />
        <CornerStoneCluster className="absolute -bottom-5 -left-4 w-14 sm:w-18 h-auto z-20 -scale-y-100 opacity-95 drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]" />
        <CornerStoneCluster className="absolute -bottom-5 -right-4 w-14 sm:w-18 h-auto z-20 -scale-x-100 -scale-y-100 opacity-95 drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]" />

        {/* Carved Zuma Stone Tablet */}
        <div className="zuma-stone-tablet relative rounded-[26px] px-4 sm:px-6 pt-5 pb-4 sm:pt-6 sm:pb-5 overflow-y-auto flex flex-col items-center gap-3">
          {/* Subtle carved stone crack SVG lines across top & sides */}
          <svg
            viewBox="0 0 400 80"
            className="pointer-events-none absolute top-0 inset-x-0 w-full h-16 opacity-35"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M90,0 L98,18 L86,32 L92,42" fill="none" stroke="#2c2219" strokeWidth="2" />
            <path d="M312,0 L306,20 L318,30" fill="none" stroke="#2c2219" strokeWidth="2" />
            <path d="M0,48 L18,54 L28,44" fill="none" stroke="#2c2219" strokeWidth="2" />
            <path d="M400,42 L382,50 L374,60" fill="none" stroke="#2c2219" strokeWidth="2" />
          </svg>

          {/* Close button top-right inside stone rim */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup petunjuk"
            className="zuma-stone-circle-btn absolute top-3 right-3 z-20 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={2.8} />
          </button>

          {/* Geccko Game brand crest */}
          <div className="relative z-10 flex flex-col items-center gap-0.5 -mt-1">
            {brandLogo}
            <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-amber-200/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              {pendingMode ? modeTitle : 'Panduan Kuil'}
            </p>
            <h2
              id="guide-title"
              className="font-display text-2xl sm:text-[28px] font-black tracking-wide gold-text leading-tight text-center"
            >
              Petunjuk Permainan
            </h2>
          </div>

          {/* 4 Recessed carved-stone instruction tiles */}
          <div className="relative z-10 w-full flex flex-col gap-2">
            <div className="zuma-stone-row rounded-2xl px-3 py-2 flex items-center gap-3">
              <StepIconAim />
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-amber-200 leading-snug">
                  1. Bidik &amp; Tembak
                </div>
                <p className="text-xs text-stone-100/90 leading-snug">
                  Arahkan kumbang emas lalu ketuk layar untuk menembak bola ke jalur batu.
                </p>
              </div>
            </div>

            <div className="zuma-stone-row rounded-2xl px-3 py-2 flex items-center gap-3">
              <StepIconMatch />
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-amber-200 leading-snug">
                  2. Cocokkan 3+ Bola
                </div>
                <p className="text-xs text-stone-100/90 leading-snug">
                  Satukan minimal 3 bola sewarna untuk memecahkan rangkaian dan raih kombo.
                </p>
              </div>
            </div>

            <div className="zuma-stone-row rounded-2xl px-3 py-2 flex items-center gap-3">
              <StepIconSwap />
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-amber-200 leading-snug">
                  3. Tukar Warna Bola
                </div>
                <p className="text-xs text-stone-100/90 leading-snug">
                  Tekan tombol <strong>Tukar</strong> (atau <kbd className="px-1 py-0.2 rounded bg-stone-800 border border-amber-300/40 text-[10px]">Spasi</kbd>) untuk ganti warna berikutnya.
                </p>
              </div>
            </div>

            <div className="zuma-stone-row rounded-2xl px-3 py-2 flex items-center gap-3">
              <StepIconGoal isRescue={isRescue} />
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-amber-200 leading-snug">
                  {isRescue ? '4. Selamatkan Anak' : '4. Jaga Kuil'}
                </div>
                <p className="text-xs text-stone-100/90 leading-snug">
                  {isRescue
                    ? 'Hancurkan semua bola sebelum pisau memotong tali batu di atas penjara!'
                    : 'Cegah bola mencapai lubang pusaran kuil sampai seluruh gelombang habis.'}
                </p>
              </div>
            </div>
          </div>

          {/* Compact power-up stone strip */}
          <div className="relative z-10 w-full flex items-center justify-center gap-3 text-[11px] text-amber-100/95 pt-0.5 flex-wrap">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-cyan-400 border border-amber-100/80 shadow" />
              Lambat
            </span>
            <span className="text-amber-300/50">·</span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-purple-400 border border-amber-100/80 shadow" />
              Mundur
            </span>
            <span className="text-amber-300/50">·</span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-yellow-300 border border-amber-100/80 shadow" />
              Bidik
            </span>
            <span className="text-amber-300/50">·</span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-orange-500 border border-amber-100/80 shadow" />
              Ledak
            </span>
          </div>

          {/* Action button */}
          <div className="relative z-10 w-full flex flex-col items-center gap-2 pt-0.5">
            {pendingMode ? (
              <button
                type="button"
                onClick={onConfirm}
                className="stone-btn-primary w-full font-display text-base font-black tracking-wider py-2.5 px-6 rounded-full flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Mulai Main!</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="stone-btn-primary w-full font-display text-base font-black tracking-wider py-2.5 px-6 rounded-full cursor-pointer"
              >
                Mengerti!
              </button>
            )}

            {pendingMode && (
              <label className="flex items-center gap-2 text-[11px] text-amber-100/90 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hideAuto}
                  onChange={(e) => onToggleHideAuto(e.target.checked)}
                  className="accent-amber-400 w-3.5 h-3.5 rounded cursor-pointer"
                />
                <span>Jangan tampilkan otomatis lagi</span>
              </label>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
