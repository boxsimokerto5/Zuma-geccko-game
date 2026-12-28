import { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  Trophy,
  Home,
  Star,
  Shield,
  Music,
  HelpCircle,
} from 'lucide-react';
import { StoneGuideModal } from './components/StoneGuideModal';
import { ZumaEngine } from './game/engine';
import {
  DIFFICULTIES,
  DifficultyId,
  GameMode,
  HudSnapshot,
  INITIAL_HUD,
  MARBLE_COLORS,
  MusicTrack,
} from './game/types';

const HIDE_GUIDE_STORAGE_KEY = 'zuma_hide_guide_v1';

const DIFFICULTY_ORDER: DifficultyId[] = ['easy', 'medium', 'hard'];

const MUSIC_LABELS: Record<MusicTrack, string> = {
  chill: 'Santai',
  intense: 'Enerjik',
  off: 'Mati',
};

const MUSIC_ORDER: MusicTrack[] = ['chill', 'intense', 'off'];

const BRAND_LOGO_SRC = '/assets/aistudio/1798442280631_317b8e9d.png';

/**
 * Tight-cropped transparent render of the Geccko Game logo preserving all rainbow sparkles.
 * Exact crop box inside 1024x1024 canvas: x=48..976 (928w), y=176..868 (692h).
 */
function GecckoBrandLogo({
  className = '',
  strongHalo = false,
}: {
  className?: string;
  strongHalo?: boolean;
}) {
  return (
    <div
      className={`relative aspect-[928/692] overflow-hidden select-none shrink-0 ${
        strongHalo ? 'brand-logo-halo-strong' : 'brand-logo-halo'
      } ${className}`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt="Geccko Game"
        draggable={false}
        className="absolute max-w-none pointer-events-none"
        style={{
          left: '-5.17%',
          top: '-25.43%',
          width: '110.34%',
          height: '147.98%',
        }}
      />
    </div>
  );
}

function ScarabLifeIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 28 24"
      className={`w-6 h-5 transition-opacity duration-200 ${active ? 'opacity-100' : 'opacity-25'}`}
      aria-hidden="true"
    >
      {/* Sweeping red/gold wings */}
      <path
        d="M14 12 L3 6 Q2 13 9 16 Z"
        fill={active ? '#e01616' : '#57534e'}
        stroke="#4a2808"
        strokeWidth="1.2"
      />
      <path
        d="M14 12 L25 6 Q26 13 19 16 Z"
        fill={active ? '#e01616' : '#57534e'}
        stroke="#4a2808"
        strokeWidth="1.2"
      />
      {/* Golden scarab body */}
      <ellipse
        cx="14"
        cy="13"
        rx="5.2"
        ry="7.4"
        fill={active ? '#f7b91c' : '#78716c'}
        stroke="#4a2808"
        strokeWidth="1.4"
      />
      {/* Turquoise jewel crest */}
      <circle
        cx="14"
        cy="11.5"
        r="2.4"
        fill={active ? '#0ca69c' : '#44403c'}
        stroke="#fef08a"
        strokeWidth="0.9"
      />
    </svg>
  );
}

function ZumaTitleEmblem() {
  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <svg
        viewBox="0 0 140 78"
        className="w-32 h-18 sm:w-36 sm:h-20 drop-shadow-[0_6px_14px_rgba(12,32,12,0.7)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="scarabGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#f5b301" />
            <stop offset="100%" stopColor="#b46910" />
          </linearGradient>
          <linearGradient id="wingRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff4d3d" />
            <stop offset="100%" stopColor="#b80f0f" />
          </linearGradient>
        </defs>
        {/* Left & Right ornate scarab wings */}
        <path
          d="M66 42 L14 20 Q12 42 42 54 L64 50 Z"
          fill="url(#wingRed)"
          stroke="url(#scarabGold)"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M74 42 L126 20 Q128 42 98 54 L76 50 Z"
          fill="url(#wingRed)"
          stroke="url(#scarabGold)"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d="M58 46 L24 32 M56 50 L30 43 M82 46 L116 32 M84 50 L110 43" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" />
        {/* Lower turquoise tail fans */}
        <path d="M62 54 L46 66 L58 64 Z" fill="#0ca69c" stroke="url(#scarabGold)" strokeWidth="2" />
        <path d="M78 54 L94 66 L82 64 Z" fill="#0ca69c" stroke="url(#scarabGold)" strokeWidth="2" />
        {/* Glowing held sun orb */}
        <circle cx="70" cy="17" r="9.5" fill="#e01616" stroke="#fef08a" strokeWidth="2.5" />
        <circle cx="67" cy="14" r="3" fill="#ff9d94" opacity="0.85" />
        {/* Golden scarab shell */}
        <ellipse cx="70" cy="46" rx="16" ry="20" fill="url(#scarabGold)" stroke="#5c3106" strokeWidth="2.8" />
        <line x1="70" y1="31" x2="70" y2="65" stroke="#854806" strokeWidth="2.2" />
        <circle cx="70" cy="44" r="7" fill="#0ca69c" stroke="#fef08a" strokeWidth="2" />
      </svg>
      <h1 className="font-display text-5xl sm:text-7xl [@media(max-height:500px)]:text-4xl font-black tracking-[0.14em] gold-text leading-none">
        ZUMA
      </h1>
      <p className="font-display text-xs sm:text-base tracking-[0.28em] text-amber-100 uppercase drop-shadow-[0_2px_6px_rgba(12,28,12,0.95)]">
        Penyelamatan Kumbang
      </p>
    </div>
  );
}

function StarProgressBar({
  progress,
  starsEarned,
  isZuma,
}: {
  progress: number;
  starsEarned: number;
  isZuma: boolean;
}) {
  return (
    <div className="relative flex-1 min-w-[96px] max-w-[230px] pt-1">
      <div className="wood-pill-bar relative h-4 sm:h-4.5 w-full rounded-full overflow-hidden">
        <div
          className="h-full transition-transform duration-150 ease-out origin-left rounded-full"
          style={{
            transform: `scaleX(${Math.max(0.02, progress)})`,
            background: isZuma
              ? 'linear-gradient(90deg, #fb923c, #facc15, #fef08a)'
              : 'linear-gradient(90deg, #f97316, #fbbf24, #fde047)',
          }}
        />
        {/* Star threshold dividers */}
        <span className="absolute top-0 bottom-0 left-[33%] w-0.5 bg-[#2a170a]/65" />
        <span className="absolute top-0 bottom-0 left-[66%] w-0.5 bg-[#2a170a]/65" />
      </div>
      {/* 3 milestone stars mounted cleanly on top of bar */}
      {[
        { pos: '33%', idx: 1 },
        { pos: '66%', idx: 2 },
        { pos: '95%', idx: 3 },
      ].map(({ pos, idx }) => {
        const lit = starsEarned >= idx;
        return (
          <Star
            key={idx}
            className={`absolute -top-0.5 -translate-x-1/2 w-5 h-5 sm:w-5.5 sm:h-5.5 transition-transform duration-200 drop-shadow-[0_2px_2px_rgba(38,18,6,0.75)] ${
              lit ? 'text-[#5b2d07] fill-[#ffd93d] scale-115' : 'text-[#3f2009] fill-[#8f5b2c]'
            }`}
            strokeWidth={2.2}
            style={{ left: pos }}
          />
        );
      })}
    </div>
  );
}

function BonusChargeGauge({ progress }: { progress: number }) {
  return (
    <div
      className="hidden sm:flex items-center gap-2 shrink-0"
      title="Muatan Bonus Emas"
    >
      <div className="wood-pill-bar relative h-4 w-24 md:w-28 rounded-full overflow-hidden">
        <div
          className="h-full transition-transform duration-150 ease-out origin-left rounded-full"
          style={{
            transform: `scaleX(${Math.max(0.02, progress)})`,
            background: 'linear-gradient(90deg, #f97316, #facc15, #fef08a)',
          }}
        />
      </div>
      <div className="relative w-7 h-6 flex items-center justify-center shrink-0" aria-hidden="true">
        <span className="absolute left-0 top-0.5 w-3.5 h-3.5 rounded-full bg-[#0b63e5] border border-amber-200/80 shadow" />
        <span className="absolute right-0 top-0.5 w-3.5 h-3.5 rounded-full bg-[#f5b301] border border-amber-100/80 shadow" />
        <span className="absolute bottom-0 left-1.5 w-3.5 h-3.5 rounded-full bg-[#e01616] border border-amber-200/80 shadow" />
      </div>
    </div>
  );
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ZumaEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [guideOpen, setGuideOpen] = useState(false);
  const [pendingMode, setPendingMode] = useState<GameMode | null>(null);
  const [hideGuideAuto, setHideGuideAuto] = useState<boolean>(() => {
    try {
      return localStorage.getItem(HIDE_GUIDE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleToggleHideGuide = (next: boolean) => {
    setHideGuideAuto(next);
    try {
      if (next) localStorage.setItem(HIDE_GUIDE_STORAGE_KEY, '1');
      else localStorage.removeItem(HIDE_GUIDE_STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  };

  const handleRequestStart = (mode: GameMode) => {
    if (!hideGuideAuto) {
      setPendingMode(mode);
      setGuideOpen(true);
      return;
    }
    engineRef.current?.startGame(mode);
  };

  const handleConfirmGuideStart = () => {
    const mode = pendingMode;
    setGuideOpen(false);
    setPendingMode(null);
    if (mode) {
      engineRef.current?.startGame(mode);
    }
  };

  const handleOpenGuideInfo = () => {
    setPendingMode(null);
    setGuideOpen(true);
  };

  const handleCloseGuide = () => {
    setGuideOpen(false);
    setPendingMode(null);
  };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new ZumaEngine(el, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const currentColor = MARBLE_COLORS[hud.currentColorId] ?? MARBLE_COLORS[0];
  const nextColor = MARBLE_COLORS[hud.nextColorId] ?? MARBLE_COLORS[1];
  const activeDiff = DIFFICULTIES[hud.difficulty] ?? DIFFICULTIES.medium;

  const modeLabel =
    hud.mode === 'rescue'
      ? 'Penyelamatan'
      : hud.mode === 'gauntlet'
        ? 'Tantangan'
        : 'Klasik';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#1f5220] select-none">
      {/* Isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-crosshair"
        aria-label="Area permainan Zuma Penyelamatan Kumbang"
      />

      {/* WebGL Error Fallback */}
      {hud.webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#1f5220] p-6">
          <div className="stone-panel rounded-xl max-w-md w-full p-8 text-center">
            <h2 className="font-display text-2xl font-bold text-amber-200 mb-3">
              WebGL Diperlukan
            </h2>
            <p className="text-amber-100/85 text-sm leading-relaxed">
              {hud.webglError}
            </p>
          </div>
        </div>
      )}

      {/* Projected 3D floating score popups */}
      {hud.phase === 'PLAYING' && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {hud.popups.map((p) => (
            <div
              key={p.id}
              className="popup-float absolute flex flex-col items-center whitespace-nowrap"
              style={{ left: `${p.x}px`, top: `${p.y}px` }}
            >
              <span
                className="font-display text-xl font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] tabular-nums"
                style={{ color: p.color }}
              >
                {p.text}
              </span>
              {p.subText && (
                <span className="font-display text-xs font-bold tracking-wider text-amber-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                  {p.subText}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Center transient banner (LEVEL START / ZUMA! / TALI PUTUS! / SELAMAT!) */}
      {hud.bannerText && hud.phase === 'PLAYING' && (
        <div
          key={hud.bannerKey}
          className="pointer-events-none fixed inset-x-0 top-[22%] z-20 flex justify-center"
        >
          <div className="banner-zoom font-display text-3xl sm:text-5xl font-black tracking-[0.14em] gold-text px-6 py-2 text-center">
            {hud.bannerText}
          </div>
        </div>
      )}

      {/* Playing HUD: warm carved wood-and-gold plank bar along top edge matching mockup */}
      {hud.phase !== 'TITLE' && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col items-center">
          <div className="pointer-events-auto wood-top-banner relative w-full flex items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-5 pt-[max(0.4rem,env(safe-area-inset-top))] pb-1.5 sm:py-2">
            {/* Corner iron/gold rivets */}
            <span className="hidden sm:block absolute left-1.5 bottom-1.5 w-2 h-2 rounded-full bg-[#e6b85c] border border-[#3f220c]" />
            <span className="hidden sm:block absolute right-1.5 bottom-1.5 w-2 h-2 rounded-full bg-[#e6b85c] border border-[#3f220c]" />

            {/* Left: Ornate Golden-Rimmed Score Plaque + Scarab Lives */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="score-scroll-plaque relative px-3 sm:px-4 h-9 sm:h-10 rounded-xl flex items-center gap-1.5">
                <span className="font-display text-base sm:text-lg font-black text-[#fff3cf] drop-shadow-[0_2px_2px_rgba(0,0,0,0.65)] tabular-nums leading-none">
                  {hud.score.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-0.5" title={`Nyawa: ${hud.lives}`}>
                {Array.from({ length: hud.maxLives }).map((_, i) => (
                  <ScarabLifeIcon key={i} active={i < hud.lives} />
                ))}
              </div>
              <div className="hidden lg:flex items-baseline gap-1.5 text-amber-100/95 whitespace-nowrap pl-1.5 border-l border-amber-200/35">
                <span className="text-[11px] uppercase tracking-wider text-amber-200">
                  {modeLabel}
                </span>
                <span className="font-display font-bold text-sm tabular-nums text-white">
                  {hud.levelNumber}
                </span>
                <span className="text-amber-200/50">·</span>
                <span className="text-[11px] text-yellow-200 font-semibold">
                  {activeDiff.label}
                </span>
              </div>
            </div>

            {/* Center: 3-Star Milestone Progress Bar */}
            <div className="flex items-center justify-center flex-1 px-1 sm:px-2 max-w-[240px]">
              <StarProgressBar
                progress={hud.progress}
                starsEarned={hud.starsEarned}
                isZuma={hud.isZuma}
              />
            </div>

            {/* Right: Bonus Charge Gauge + Round Embossed Wood-Gold Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <BonusChargeGauge progress={hud.chargeProgress} />
              <button
                type="button"
                onClick={() => engineRef.current?.cycleMusicTrack()}
                className={`wood-circle-btn h-9 w-9 sm:h-10 sm:w-10 rounded-full flex items-center justify-center cursor-pointer ${
                  hud.musicTrack === 'off' ? 'opacity-65' : ''
                }`}
                aria-label={`Musik: ${MUSIC_LABELS[hud.musicTrack]}`}
                title={`Musik: ${MUSIC_LABELS[hud.musicTrack]} (klik untuk ganti)`}
              >
                <Music className="w-4 h-4 sm:w-4.5 sm:h-4.5 drop-shadow" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="wood-circle-btn h-9 w-9 sm:h-10 sm:w-10 rounded-full flex items-center justify-center cursor-pointer"
                aria-label={hud.muted ? 'Nyalakan suara' : 'Matikan suara'}
                title={hud.muted ? 'Nyalakan suara (M)' : 'Matikan suara (M)'}
              >
                {hud.muted ? (
                  <VolumeX className="w-4 h-4 sm:w-4.5 sm:h-4.5 drop-shadow" />
                ) : (
                  <Volume2 className="w-4 h-4 sm:w-4.5 sm:h-4.5 drop-shadow" />
                )}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="wood-circle-btn h-9 w-9 sm:h-10 sm:w-10 rounded-full flex items-center justify-center cursor-pointer"
                aria-label={hud.phase === 'PAUSED' ? 'Lanjutkan' : 'Jeda'}
                title={hud.phase === 'PAUSED' ? 'Lanjutkan' : 'Jeda'}
              >
                {hud.phase === 'PAUSED' ? (
                  <Play className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-current drop-shadow" />
                ) : (
                  <Pause className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-current drop-shadow" />
                )}
              </button>
            </div>
          </div>

          {/* Active power-up timers ribbon */}
          {(hud.slowTimer > 0 || hud.reverseTimer > 0 || hud.accuracyTimer > 0) && (
            <div className="mt-2 flex items-center gap-3 px-3.5 py-1 rounded-full bg-[#3b2412]/92 border border-amber-400/60 text-xs font-semibold tracking-wide shadow-md">
              {hud.slowTimer > 0 && (
                <span className="text-cyan-200 tabular-nums">
                  Lambat {hud.slowTimer.toFixed(1)}d
                </span>
              )}
              {hud.reverseTimer > 0 && (
                <span className="text-purple-200 tabular-nums">
                  Mundur {hud.reverseTimer.toFixed(1)}d
                </span>
              )}
              {hud.accuracyTimer > 0 && (
                <span className="text-yellow-300 tabular-nums">
                  Bidik {hud.accuracyTimer.toFixed(1)}d
                </span>
              )}
            </div>
          )}
        </header>
      )}

      {/* Bottom-Right Leafy Floral Carved Wood Marble Swap Button (Playing only) */}
      {hud.phase === 'PLAYING' && (
        <div className="fixed bottom-[max(0.45rem,env(safe-area-inset-bottom))] right-2.5 sm:bottom-3.5 sm:right-4 z-20 flex items-center">
          {/* Decorative jungle vine, leaves & sunny yellow 5-petal flower hugging left edge of Swap button */}
          <svg
            viewBox="0 0 110 70"
            className="pointer-events-none absolute -left-6 sm:-left-8 -bottom-1 sm:-bottom-1.5 w-15 h-10 sm:w-20 sm:h-14 drop-shadow-[0_2px_4px_rgba(8,26,8,0.55)]"
            aria-hidden="true"
          >
            <path d="M98,56 Q62,64 26,48 Q8,40 4,58" fill="none" stroke="#6b4423" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M36,46 Q18,24 4,28 Q16,44 36,46 Z" fill="#46b82e" stroke="#1e5413" strokeWidth="2.2" />
            <path d="M52,54 Q40,34 62,28 Q64,46 52,54 Z" fill="#63d13b" stroke="#226315" strokeWidth="2.2" />
            <g transform="translate(26,40)">
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-9"
                  rx="5.5"
                  ry="9.5"
                  fill="#ffe02b"
                  stroke="#a86e00"
                  strokeWidth="1.4"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle cx="0" cy="0" r="4.8" fill="#ea8a00" />
            </g>
          </svg>

          <button
            type="button"
            onClick={() => engineRef.current?.swapMarble()}
            disabled={!hud.canSwap}
            className="wood-swap-pill relative z-10 px-3 sm:px-4 h-10 sm:h-11 rounded-full flex items-center gap-2 text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
            title="Tukar bola (Spasi / Klik Kanan)"
          >
            <div className="flex items-center -space-x-1.5">
              <span
                className="w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-full border-2 border-[#fff3cf]/90 shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.35),inset_2px_2px_3px_rgba(255,255,255,0.45)]"
                style={{ background: currentColor.hex }}
              />
              <span
                className="w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-full border-2 border-[#fff3cf]/85 shadow-[inset_-2px_-2px_3px_rgba(0,0,0,0.35),inset_2px_2px_3px_rgba(255,255,255,0.45)]"
                style={{ background: nextColor.hex }}
              />
            </div>
            <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#fff3cf] drop-shadow" strokeWidth={2.5} />
            <span className="whitespace-nowrap drop-shadow-[0_1px_2px_rgba(40,18,6,0.85)]">Tukar</span>
          </button>
        </div>
      )}

      {/* In-game bottom-left developer logo badge (clear of bottom marble rail) */}
      {hud.phase === 'PLAYING' && (
        <div className="pointer-events-none fixed bottom-[max(0.4rem,env(safe-area-inset-bottom))] left-2.5 sm:bottom-3.5 sm:left-4 z-20 opacity-95">
          <GecckoBrandLogo className="w-[68px] sm:w-24" />
        </div>
      )}

      {/* Title Screen Overlay over Live Sunlit 3D Rescue Meadow */}
      {hud.phase === 'TITLE' && !hud.webglError && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-between pt-4 sm:pt-6 [@media(max-height:500px)]:pt-2 pointer-events-none">
          {/* Developer Brand Emblem top-left */}
          <div className="pointer-events-none fixed top-2.5 left-2.5 sm:top-4 sm:left-5 z-40 brand-float">
            <GecckoBrandLogo className="w-20 sm:w-32 [@media(max-height:500px)]:w-20" strongHalo />
          </div>

          {/* Stone Help Button top-right */}
          <button
            type="button"
            onClick={handleOpenGuideInfo}
            aria-label="Petunjuk permainan"
            title="Petunjuk permainan"
            className="pointer-events-auto zuma-stone-circle-btn fixed top-3 right-3 sm:top-4 sm:right-5 z-40 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center cursor-pointer"
          >
            <HelpCircle className="w-5 h-5 sm:w-5.5 sm:h-5.5 drop-shadow" strokeWidth={2.4} />
          </button>

          <div className="px-4 [@media(max-height:500px)]:scale-85">
            <ZumaTitleEmblem />
          </div>

          {/* Sweeping casual sky-blue & white floral curved bottom banner arch */}
          <div className="pointer-events-auto relative w-full flex flex-col items-center justify-end pt-8 sm:pt-12 pb-3 sm:pb-5 px-4 [@media(max-height:500px)]:pt-6 [@media(max-height:500px)]:pb-2">
            {/* Curved white-rimmed royal-blue dome SVG */}
            <svg
              viewBox="0 0 1200 280"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-full drop-shadow-[0_-6px_18px_rgba(8,32,12,0.48)]"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="bannerBlueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3bb9ff" />
                  <stop offset="52%" stopColor="#1480f5" />
                  <stop offset="100%" stopColor="#0850bd" />
                </linearGradient>
              </defs>
              {/* Thick glossy white curved arch rim */}
              <path
                d="M0,120 Q600,-24 1200,120 L1200,280 L0,280 Z"
                fill="#ffffff"
              />
              {/* Inner bright blue arch body */}
              <path
                d="M0,136 Q600,-4 1200,136 L1200,280 L0,280 Z"
                fill="url(#bannerBlueGrad)"
              />
            </svg>

            {/* Left corner lush green leaves & bright yellow flowers */}
            <svg
              viewBox="0 0 180 150"
              className="pointer-events-none absolute left-0 bottom-0 w-20 sm:w-32 md:w-44 h-auto opacity-95"
              aria-hidden="true"
            >
              <path d="M-10,150 Q15,45 78,28 Q56,88 30,150 Z" fill="#2d9e36" stroke="#14541c" strokeWidth="3" />
              <path d="M18,150 Q55,70 118,58 Q88,108 58,150 Z" fill="#52c938" stroke="#1b631e" strokeWidth="3" />
              <path d="M62,150 Q92,98 148,106 Q116,130 96,150 Z" fill="#7be042" stroke="#22701d" strokeWidth="2.5" />
              {/* Sunny yellow 5-petal flowers */}
              {[
                [46, 86, 1.05],
                [88, 114, 0.85],
                [26, 124, 0.9],
              ].map(([fx, fy, sc], i) => (
                <g key={i} transform={`translate(${fx},${fy}) scale(${sc})`}>
                  {[0, 72, 144, 216, 288].map((deg) => (
                    <ellipse
                      key={deg}
                      cx="0"
                      cy="-13"
                      rx="8"
                      ry="13"
                      fill="#ffe02b"
                      stroke="#cc8800"
                      strokeWidth="1.5"
                      transform={`rotate(${deg})`}
                    />
                  ))}
                  <circle cx="0" cy="0" r="7" fill="#f59e0b" />
                </g>
              ))}
            </svg>

            {/* Right corner mirrored lush green leaves & bright yellow flowers */}
            <svg
              viewBox="0 0 180 150"
              className="pointer-events-none absolute right-0 bottom-0 w-20 sm:w-32 md:w-44 h-auto -scale-x-100 opacity-95"
              aria-hidden="true"
            >
              <path d="M-10,150 Q15,45 78,28 Q56,88 30,150 Z" fill="#2d9e36" stroke="#14541c" strokeWidth="3" />
              <path d="M18,150 Q55,70 118,58 Q88,108 58,150 Z" fill="#52c938" stroke="#1b631e" strokeWidth="3" />
              <path d="M62,150 Q92,98 148,106 Q116,130 96,150 Z" fill="#7be042" stroke="#22701d" strokeWidth="2.5" />
              {[
                [46, 86, 1.05],
                [88, 114, 0.85],
                [26, 124, 0.9],
              ].map(([fx, fy, sc], i) => (
                <g key={i} transform={`translate(${fx},${fy}) scale(${sc})`}>
                  {[0, 72, 144, 216, 288].map((deg) => (
                    <ellipse
                      key={deg}
                      cx="0"
                      cy="-13"
                      rx="8"
                      ry="13"
                      fill="#ffe02b"
                      stroke="#cc8800"
                      strokeWidth="1.5"
                      transform={`rotate(${deg})`}
                    />
                  ))}
                  <circle cx="0" cy="0" r="7" fill="#f59e0b" />
                </g>
              ))}
            </svg>

            {/* Centered casual banner content */}
            <div className="relative z-10 flex flex-col items-center gap-2 [@media(max-height:500px)]:gap-1.5 max-w-xl w-full">
              <div className="font-display casual-gold-title text-2xl sm:text-3xl [@media(max-height:500px)]:text-xl font-black tracking-wide leading-tight text-center">
                MODE PENYELAMATAN!
              </div>

              {/* Difficulty Selector: Mudah / Sedang / Berat */}
              <div
                className="bg-[#063685]/75 border border-sky-200/70 rounded-full p-1 flex items-center gap-1 shadow-inner"
                role="radiogroup"
                aria-label="Pilih tingkat kesulitan"
              >
                {DIFFICULTY_ORDER.map((id) => {
                  const cfg = DIFFICULTIES[id];
                  const selected = hud.difficulty === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => engineRef.current?.setDifficulty(id)}
                      className={`px-3.5 sm:px-4 py-1 rounded-full text-xs sm:text-sm font-bold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-gradient-to-b from-[#fef08a] to-[#f59e0b] text-[#3a1a03] shadow'
                          : 'text-sky-50 hover:bg-white/15'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>

              {/* Primary & Secondary Mode Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRequestStart('rescue')}
                  className="stone-btn-primary font-display text-sm sm:text-base font-black tracking-wider px-6 py-2 rounded-full flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Shield className="w-4 h-4 fill-current" />
                  <span>Main Sekarang</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestStart('arcade')}
                  className="stone-btn-jade font-display text-xs sm:text-sm font-bold tracking-wider px-4 py-2 rounded-full whitespace-nowrap cursor-pointer"
                >
                  Klasik
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestStart('gauntlet')}
                  className="stone-btn-jade font-display text-xs sm:text-sm font-bold tracking-wider px-4 py-2 rounded-full whitespace-nowrap cursor-pointer"
                >
                  Tantangan
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 text-[11px] text-sky-100/95">
                <span>{activeDiff.desc} · {activeDiff.scoreMul}×</span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.cycleMusicTrack()}
                  className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#063685]/70 border border-sky-200/50 text-sky-50 font-semibold hover:bg-[#0844a8] transition cursor-pointer"
                  title="Ganti musik latar"
                >
                  <Music className="w-3 h-3" />
                  <span>Musik: {MUSIC_LABELS[hud.musicTrack]}</span>
                </button>
                {hud.highScore > 0 && (
                  <span className="flex items-center gap-1 font-bold text-yellow-300 tabular-nums">
                    <Trophy className="w-3.5 h-3.5" />
                    {hud.highScore.toLocaleString('id-ID')}
                  </span>
                )}
              </div>
              <div className="text-[10px] tracking-[0.2em] uppercase text-sky-100/75 font-semibold">
                © Geccko Game
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.phase === 'PAUSED' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="stone-panel rounded-2xl max-w-sm w-full p-7 text-center flex flex-col items-center gap-4">
            <GecckoBrandLogo className="w-24 sm:w-28 -mb-1" strongHalo />
            <h2 className="font-display text-3xl font-bold gold-text">Permainan Dijeda</h2>
            <div className="w-full flex items-center justify-center gap-1.5 bg-[#2a170a]/75 border border-amber-400/35 rounded-full p-1">
              {MUSIC_ORDER.map((track) => {
                const active = hud.musicTrack === track;
                return (
                  <button
                    key={track}
                    type="button"
                    onClick={() => engineRef.current?.setMusicTrack(track)}
                    className={`flex-1 py-1 px-2 rounded-full text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1 ${
                      active
                        ? 'bg-gradient-to-b from-[#fef08a] to-[#f59e0b] text-[#3a1a03] shadow'
                        : 'text-amber-100/80 hover:bg-white/10'
                    }`}
                  >
                    {track === 'chill' && <Music className="w-3 h-3" />}
                    <span>{MUSIC_LABELS[track]}</span>
                  </button>
                );
              })}
            </div>
            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="stone-btn-primary font-display font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Lanjutkan</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.retryLevel()}
                className="stone-btn-jade font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Ulangi Level</span>
              </button>
              <button
                type="button"
                onClick={handleOpenGuideInfo}
                className="stone-btn-jade font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Petunjuk Permainan</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.goToTitle()}
                className="stone-btn-jade font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Menu Utama</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Clear Modal */}
      {hud.phase === 'LEVEL_CLEAR' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
          <div className="stone-panel rounded-2xl max-w-md w-full p-7 text-center flex flex-col gap-5">
            <div>
              <p className="text-xs uppercase tracking-[0.26em] text-amber-200/90 mb-1">
                {modeLabel} · Level {hud.levelNumber} Selesai
              </p>
              <h2 className="font-display text-3xl font-black gold-text">
                {hud.levelName}
              </h2>
              <div className="flex items-center justify-center gap-2 mt-3">
                {[1, 2, 3].map((idx) => (
                  <Star
                    key={idx}
                    className={`w-8 h-8 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] ${
                      hud.starsEarned >= idx
                        ? 'text-yellow-300 fill-yellow-400'
                        : 'text-[#8c6438] fill-[#472d18]'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 py-3 border-y border-amber-400/35">
              <div>
                <div className="text-[11px] text-amber-100/80">Bonus Emas</div>
                <div className="font-display text-lg font-bold text-yellow-300 tabular-nums">
                  +{hud.levelBonus.toLocaleString('id-ID')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-amber-100/80">Kombo Maks</div>
                <div className="font-display text-lg font-bold text-amber-100 tabular-nums">
                  x{Math.max(1, hud.bestCombo)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-amber-100/80">Koin Emas</div>
                <div className="font-display text-lg font-bold text-yellow-300 tabular-nums">
                  {hud.coinsHit}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.nextLevel()}
                className="stone-btn-primary font-display text-base font-bold py-3 rounded-xl cursor-pointer"
              >
                Level Berikutnya
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.goToTitle()}
                className="stone-btn-jade text-sm font-semibold py-2.5 rounded-xl cursor-pointer"
              >
                Menu Utama
              </button>
            </div>
            <div className="flex justify-center pt-1 opacity-90">
              <GecckoBrandLogo className="w-20" />
            </div>
          </div>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {(hud.phase === 'VICTORY' || hud.phase === 'GAME_OVER') && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="stone-panel rounded-2xl max-w-md w-full p-7 text-center flex flex-col items-center gap-4">
            <GecckoBrandLogo className="w-24 sm:w-28 -mb-1" strongHalo />
            <div>
              <p className="text-xs uppercase tracking-[0.26em] text-amber-200/90 mb-1">
                {hud.phase === 'VICTORY'
                  ? `Semua Level ${modeLabel} Selesai · ${activeDiff.label}`
                  : `${modeLabel} · Level ${hud.levelNumber} · ${activeDiff.label}`}
              </p>
              <h2 className="font-display text-4xl font-black gold-text">
                {hud.phase === 'VICTORY' ? 'Kemenangan!' : 'Permainan Selesai'}
              </h2>
            </div>

            <div className="w-full grid grid-cols-2 gap-4 py-3 border-y border-amber-400/35">
              <div>
                <div className="text-[11px] text-amber-100/80">Skor Akhir</div>
                <div className="font-display text-2xl font-bold text-amber-100 tabular-nums">
                  {hud.score.toLocaleString('id-ID')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-amber-100/80">Skor Terbaik</div>
                <div className="font-display text-2xl font-bold text-yellow-300 tabular-nums">
                  {hud.highScore.toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.startGame(hud.mode)}
                className="stone-btn-primary font-display text-base font-bold py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Main Lagi</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.goToTitle()}
                className="stone-btn-jade text-sm font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Menu Utama</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Carved-Stone Zuma How-To-Play Guide Modal */}
      <StoneGuideModal
        open={guideOpen}
        pendingMode={pendingMode}
        hideAuto={hideGuideAuto}
        brandLogo={<GecckoBrandLogo className="w-24 sm:w-28" strongHalo />}
        onToggleHideAuto={handleToggleHideGuide}
        onConfirm={handleConfirmGuideStart}
        onClose={handleCloseGuide}
      />
    </div>
  );
}
