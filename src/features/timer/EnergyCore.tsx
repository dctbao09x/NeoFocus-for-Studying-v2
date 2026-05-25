'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import type { TimerMode } from '../../types';

interface EnergyCoreProps {
  currentRound: number;
  displayTime: string;
  focusMode: boolean;
  isRunning: boolean;
  canStart: boolean;
  maxTime: number;
  mode: TimerMode;
  progress: number;
  themeColor: string;
  totalRounds: number;
  onMode: (mode: TimerMode) => void;
  onReset: () => void;
  onSkip: () => void;
  onToggle: () => void;
  onRequestStart: () => void;
  onUpdateConfig?: (cfg: any) => void;
  config?: any;
}

const MODE_LABELS: Record<TimerMode, string> = {
  pomodoro:   'Tập Trung',
  shortBreak: 'Nghỉ Ngắn',
  longBreak:  'Nghỉ Dài',
  stopwatch:  'Đồng Hồ',
  custom:     'Tùy Chỉnh',
};

/** Tick marks for the outer medallion ring */
function MedallionRing({ progress, isRunning }: { progress: number; isRunning: boolean }) {
  const R_OUTER = 152;
  const R_INNER = 144;
  const R_PROGRESS = 138;
  const CIRCUMFERENCE = 2 * Math.PI * R_PROGRESS;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const ticks = Array.from({ length: 60 }, (_, i) => {
    const angle = (i / 60) * 360 - 90;
    const rad = (angle * Math.PI) / 180;
    const major = i % 5 === 0;
    const r1 = major ? R_INNER - 4 : R_INNER;
    const r2 = R_OUTER;
    const x1 = 160 + Math.cos(rad) * r1;
    const y1 = 160 + Math.sin(rad) * r1;
    const x2 = 160 + Math.cos(rad) * r2;
    const y2 = 160 + Math.sin(rad) * r2;
    return { x1, y1, x2, y2, major, i };
  });

  // Decorative dots at 12 cardinal positions
  const cardinalDots = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * 360 - 90;
    const rad = (angle * Math.PI) / 180;
    const r = R_OUTER + 8;
    return {
      cx: 160 + Math.cos(rad) * r,
      cy: 160 + Math.sin(rad) * r,
      major: i % 3 === 0,
    };
  });

  return (
    <svg
      className="absolute inset-0 w-full h-full"
      viewBox="0 0 320 320"
      style={{ animation: 'medallion-breathe 4s ease-in-out infinite' }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="center-dark" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0a0602" stopOpacity="0.98" />
          <stop offset="70%" stopColor="#120904" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#1e1208" stopOpacity="0.92" />
        </radialGradient>
        <radialGradient id="ember-glow" cx="50%" cy="30%" r="60%">
          <stop offset="0%" stopColor="rgba(200,80,20,0.12)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
        <filter id="bronze-glow">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* ── OUTER DECORATIVE RING ── */}
      <circle cx="160" cy="160" r="158" fill="none"
        stroke="rgba(107,76,26,0.5)" strokeWidth="1" />
      <circle cx="160" cy="160" r="154" fill="none"
        stroke="rgba(200,134,42,0.25)" strokeWidth="0.5" />

      {/* Cardinal dots */}
      {cardinalDots.map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy}
          r={d.major ? 3.5 : 2}
          fill={d.major ? 'var(--bronze-bright)' : 'var(--bronze)'}
          opacity={d.major ? 0.9 : 0.5}
          filter={d.major ? 'url(#bronze-glow)' : undefined}
        />
      ))}

      {/* Tick marks */}
      {ticks.map(({ x1, y1, x2, y2, major, i }) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
          stroke={major ? 'var(--bronze-mid)' : 'rgba(107,76,26,0.4)'}
          strokeWidth={major ? 1.5 : 0.8}
        />
      ))}

      {/* Main ring border */}
      <circle cx="160" cy="160" r="144" fill="none"
        stroke="var(--bronze)" strokeWidth="2"
        filter="url(#bronze-glow)" />
      <circle cx="160" cy="160" r="140" fill="none"
        stroke="rgba(107,76,26,0.4)" strokeWidth="1" />

      {/* ── CENTER FILL ── */}
      <circle cx="160" cy="160" r="138" fill="url(#center-dark)" />
      <circle cx="160" cy="160" r="138" fill="url(#ember-glow)" />

      {/* ── PROGRESS ARC ── */}
      <circle cx="160" cy="160" r={R_PROGRESS}
        fill="none"
        stroke="rgba(107,76,26,0.3)" strokeWidth="5"
      />
      <motion.circle
        cx="160" cy="160" r={R_PROGRESS}
        fill="none"
        stroke={isRunning ? 'var(--bronze-trim)' : 'var(--bronze-mid)'}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={CIRCUMFERENCE}
        initial={{ rotate: -90, strokeDashoffset: CIRCUMFERENCE }}
        animate={{ strokeDashoffset: dashOffset }}
        style={{ transformOrigin: 'center' }}
        transition={{ type: 'spring', stiffness: 40, damping: 16 }}
        filter={isRunning ? 'url(#bronze-glow)' : undefined}
      />

      {/* Inner decorative ring */}
      <circle cx="160" cy="160" r="118" fill="none"
        stroke="rgba(107,76,26,0.3)" strokeWidth="1" />
      <circle cx="160" cy="160" r="114" fill="none"
        stroke="rgba(200,134,42,0.1)" strokeWidth="0.5" />

      {/* Rotating military insignia ring */}
      <motion.g
        style={{ transformOrigin: 'center' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
      >
        <circle cx="160" cy="160" r="110" fill="none" stroke="rgba(200,80,20,0.15)" strokeWidth="0.5" strokeDasharray="4 8" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * 45) * Math.PI / 180;
          return (
            <polygon key={i}
              points={`${160 + Math.cos(a)*108},${160 + Math.sin(a)*108} ${160 + Math.cos(a+0.05)*112},${160 + Math.sin(a+0.05)*112} ${160 + Math.cos(a-0.05)*112},${160 + Math.sin(a-0.05)*112}`}
              fill="rgba(212,168,71,0.25)"
            />
          );
        })}
      </motion.g>

      {/* Internal Reflection / Glassmorphism highlight */}
      <ellipse cx="160" cy="90" rx="90" ry="40" fill="url(#ember-glow)" opacity="0.4" style={{ mixBlendMode: 'screen' }} />

      {/* ── TOP STAR ── */}
      <text x="160" y="22" textAnchor="middle"
        fontSize="18" fill="var(--gold)"
        style={{ filter: 'drop-shadow(0 0 6px rgba(212,168,71,0.8))' }}
        fontFamily="serif"
      >★</text>

      {/* Laurel dots arc left */}
      {Array.from({ length: 6 }, (_, i) => {
        const a = (-150 + i * 20) * Math.PI / 180;
        return <circle key={`l${i}`}
          cx={160 + Math.cos(a) * 124} cy={160 + Math.sin(a) * 124}
          r={i === 0 || i === 5 ? 2 : 1.5}
          fill="rgba(200,134,42,0.5)" />;
      })}
      {/* Laurel dots arc right */}
      {Array.from({ length: 6 }, (_, i) => {
        const a = (-30 + i * 20) * Math.PI / 180;
        return <circle key={`r${i}`}
          cx={160 + Math.cos(a) * 124} cy={160 + Math.sin(a) * 124}
          r={i === 0 || i === 5 ? 2 : 1.5}
          fill="rgba(200,134,42,0.5)" />;
      })}
    </svg>
  );
}

export function EnergyCore({
  currentRound, displayTime, focusMode, isRunning, canStart,
  maxTime, mode, progress, themeColor, totalRounds,
  onMode, onReset, onSkip, onToggle, onRequestStart, onUpdateConfig, config: fullConfig,
}: EnergyCoreProps) {
  const isBreak = mode === 'shortBreak' || mode === 'longBreak';
  const notStarted = !isRunning && !canStart && mode === 'pomodoro';

  const handlePlayPause = () => {
    if (!isRunning && !canStart && mode === 'pomodoro') onRequestStart();
    else onToggle();
  };

  return (
    <div
      className={`relative flex flex-col items-center select-none ${focusMode ? 'scale-[1.18]' : 'scale-[1.12]'}`}
      style={{ transition: 'transform 0.8s cubic-bezier(.22,.68,0,1.2)' }}
    >
      {/* ── MODE SELECTOR ── */}
      <div className="mb-6 flex gap-1">
        {(['pomodoro', 'shortBreak', 'longBreak'] as const).map((item) => (
          <button
            key={item}
            onClick={() => onMode(item)}
            className={`cmd-mode-btn ${mode === item ? 'active' : ''}`}
          >
            {MODE_LABELS[item]}
          </button>
        ))}
      </div>

      {/* ── MEDALLION CONTAINER ── */}
      <div className="relative" style={{ width: 320, height: 320 }}>

        {/* Ambient atmospheric pulse affecting fog */}
        <motion.div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{ 
            background: 'radial-gradient(circle, rgba(220,100,30,0.18) 0%, rgba(180,60,10,0.08) 50%, transparent 100%)',
            filter: 'blur(20px)'
          }}
          animate={{ 
            opacity: isRunning ? [0.6, 1.2, 0.6] : [0.3, 0.6, 0.3], 
            scale: isRunning ? [1.2, 1.5, 1.2] : [1, 1.1, 1] 
          }}
          transition={{ duration: isRunning ? 3 : 6, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Core Medallion Glow */}
        <motion.div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(200,80,20,0.15) 0%, transparent 70%)' }}
          animate={{ opacity: isRunning ? [0.6, 1, 0.6] : [0.3, 0.5, 0.3], scale: isRunning ? [1, 1.08, 1] : [1, 1.03, 1] }}
          transition={{ duration: isRunning ? 2.5 : 5, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Medallion SVG ring */}
        <MedallionRing progress={progress} isRunning={isRunning} />

        {/* ── CENTER CONTENT ── */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {/* Session label */}
          <div
            className="font-pixel text-[8px] uppercase tracking-[0.25em] mb-1"
            style={{ color: 'rgba(212,168,71,0.5)' }}
          >
            ★ Phiên {currentRound}/{totalRounds} ★
          </div>

          {/* Mode sub-label */}
          <div
            className="font-pixel text-[8px] uppercase tracking-[0.2em] mb-2"
            style={{ color: 'rgba(200,100,20,0.6)' }}
          >
            {isBreak ? (mode === 'longBreak' ? 'Nghỉ Dài' : 'Nghỉ Ngắn') : 'Tập Trung'}
          </div>

          {/* TIME DISPLAY — Interactive when not running */}
          <motion.div
            key={displayTime}
            initial={{ y: -4, opacity: 0.8, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            onClick={() => {
              if (!isRunning && onUpdateConfig && fullConfig) {
                const currentMins = Math.floor(maxTime / 60);
                const presets = [20, 25, 45, 50, 120];
                let nextIdx = (presets.indexOf(currentMins) + 1) % presets.length;
                if (nextIdx === -1) nextIdx = 0; // Default if custom time
                const nextMins = presets[nextIdx];
                onUpdateConfig({ ...fullConfig, [mode]: nextMins * 60 });
              }
            }}
            className={!isRunning ? "cursor-pointer hover:scale-105 active:scale-95 transition-transform" : ""}
            style={{
              fontFamily: 'VT323, monospace',
              fontSize: 'clamp(56px, 9vw, 84px)',
              lineHeight: 1,
              letterSpacing: '0.04em',
              color: '#f0c860',
              textShadow: isRunning
                ? '0 0 40px rgba(240,168,60,0.8), 0 0 80px rgba(200,80,20,0.4), 3px 3px 0 rgba(0,0,0,0.7)'
                : '0 0 20px rgba(212,168,71,0.4), 3px 3px 0 rgba(0,0,0,0.6)',
            }}
          >
            {displayTime}
          </motion.div>

          {/* Duration tag */}
          <div
            className="mt-2 font-pixel text-[8px] tracking-widest uppercase px-3 py-0.5"
            style={{
              color: 'rgba(212,168,71,0.4)',
              border: '1px solid rgba(107,76,26,0.35)',
              background: 'rgba(0,0,0,0.4)',
            }}
          >
            {Math.floor(maxTime / 60)}p
          </div>

          {/* Hint when not ready to start */}
          <AnimatePresence>
            {notStarted && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-3 font-pixel text-[8px] uppercase tracking-widest text-center px-2"
                style={{ color: 'rgba(200,100,20,0.7)' }}
              >
                Nhấn Bắt Đầu để thiết lập phiên
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── SLOGAN ── */}
      <div
        className="mt-4 font-pixel text-[7px] uppercase tracking-[0.32em]"
        style={{ color: 'rgba(212,168,71,0.3)' }}
      >
        Vì Độc Lập — Tự Do — Hạnh Phúc
      </div>

      {/* ── CONTROLS ── */}
      <div className="mt-4 flex items-center justify-center gap-4">
        <motion.button
          className="cmd-icon-btn"
          style={{ width: 48, height: 48, borderBottom: '3px solid rgba(0,0,0,0.5)' }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92, y: 2 }}
          onClick={onReset}
          aria-label="Đặt lại"
        >
          <RotateCcw size={18} />
        </motion.button>

        {/* Main hexagonal play/pause */}
        <motion.button
          style={{
            width: 76, height: 76,
            clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
            background: notStarted
              ? 'linear-gradient(160deg, #9a3a08, #6a2208, #3a1205)'
              : isRunning
                ? 'linear-gradient(160deg, #7a2005, #4a1003, #280802)'
                : 'linear-gradient(160deg, #8a3808, #5a2008, #3a1205)',
            border: `2px solid ${isRunning ? 'rgba(204,85,17,0.8)' : 'var(--bronze-bright)'}`,
            boxShadow: `0 4px 0 rgba(0,0,0,0.7), 0 0 ${isRunning ? '40px rgba(200,60,10,0.6)' : '24px rgba(200,80,20,0.35)'}, inset 0 1px 0 rgba(240,160,48,0.3)`,
            color: '#f0c860',
            marginTop: -4, // Optical adjustment for hexagon shape
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ y: 4, scale: 0.97 }}
          onClick={handlePlayPause}
          aria-label={isRunning ? 'Tạm dừng' : 'Bắt đầu'}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={isRunning ? 'pause' : 'play'}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ duration: 0.1 }}
            >
              {isRunning
                ? <Pause size={28} fill="currentColor" />
                : <Play size={28} fill="currentColor" style={{ marginLeft: 4 }} />
              }
            </motion.div>
          </AnimatePresence>
        </motion.button>

        <motion.button
          className="cmd-icon-btn"
          style={{ width: 48, height: 48, borderBottom: '3px solid rgba(0,0,0,0.5)' }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92, y: 2 }}
          onClick={onSkip}
          aria-label="Bỏ qua"
        >
          <SkipForward size={18} />
        </motion.button>
      </div>
    </div>
  );
}
