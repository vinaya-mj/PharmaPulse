import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { FastForward } from 'lucide-react';

/**
 * PharmaPulse Premium Animated Brand Logo + Navbar Integration
 *
 * Sequence:
 * Stage 1 — Tablet launch (0–650 ms):
 *   - Fast, smooth launch of a glowing medicine tablet/capsule orb.
 *   - Circular orbital spin with motion trails and rapid acceleration.
 *
 * Stage 2 — Circular burst (650–1350 ms):
 *   - Elegant circular burst around the tablet (firework/orbit effect).
 *   - Particles and glowing trails in PharmaPulse colors: navy blue, cyan, teal, orange, and green.
 *
 * Stage 3 — Logo formation (1350–2100 ms):
 *   - Spinning tablet/orbit energy coalesces into the circular PharmaPulse logo emblem.
 *   - Premium glow, radial pulse, and scale effect as the emblem assembles.
 *
 * Stage 4 — Dock into the navbar (2100–2900 ms):
 *   - Logo smoothly glides from center into the exact navbar brand coordinates.
 *   - Scales down to 40-44px circular icon right beside the "PharmaPulse" brand text.
 *   - Background reveals existing website content smoothly with zero layout shifts.
 *
 * Stage 5 — Permanent branding (2900 ms onwards):
 *   - Icon and PharmaPulse text settle and stay permanently in the navbar.
 *   - Never hidden or removed. Stored in sessionStorage ('pharmapulse_brand_animated').
 */
export const LogoAssemblyHero = ({ onComplete }) => {
  const prefersReducedMotion = useReducedMotion();
  const [stage, setStage] = useState('tablet_launch'); // 'tablet_launch' -> 'circular_burst' -> 'logo_formed' -> 'docking' -> 'docked'
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [navCoords, setNavCoords] = useState(null);

  const findVisibleNavbarIcon = () => {
    const candidates = [
      ...document.querySelectorAll('[data-navbar-logo-icon="true"]'),
      ...document.querySelectorAll('[data-navbar-logo="true"] img'),
      ...document.querySelectorAll('img[alt="PharmaPulse Emblem"]'),
    ];
    for (const el of candidates) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return { el, rect };
      }
    }
    return null;
  };

  const measureNavTarget = () => {
    setViewport({ width: window.innerWidth, height: window.innerHeight });
    const found = findVisibleNavbarIcon();
    if (found) {
      const { rect } = found;
      setNavCoords({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
    }
  };

  const handleComplete = () => {
    try {
      sessionStorage.setItem('pharmapulse_brand_animated', 'true');
    } catch (e) {
      // safe fallback
    }
    document.documentElement.removeAttribute('data-logo-animating');
    setStage('docked');
    if (onComplete) onComplete();
  };

  useEffect(() => {
    if (prefersReducedMotion) {
      handleComplete();
      return undefined;
    }

    document.documentElement.setAttribute('data-logo-animating', 'true');
    measureNavTarget();

    let resizeObserver = null;
    const found = findVisibleNavbarIcon();
    if (found && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => measureNavTarget());
      resizeObserver.observe(found.el);
      if (found.el.closest('header')) {
        resizeObserver.observe(found.el.closest('header'));
      }
    }

    window.addEventListener('resize', measureNavTarget);
    window.addEventListener('scroll', measureNavTarget, { passive: true });

    // Precise Stage Choreography (Total ~2.9s)
    const tBurst = setTimeout(() => {
      setStage('circular_burst');
    }, 650);

    const tForm = setTimeout(() => {
      measureNavTarget();
      setStage('logo_formed');
    }, 1350);

    const tDock = setTimeout(() => {
      measureNavTarget();
      setStage('docking');
    }, 2100);

    const tDone = setTimeout(() => {
      handleComplete();
    }, 2900);

    return () => {
      document.documentElement.removeAttribute('data-logo-animating');
      window.removeEventListener('resize', measureNavTarget);
      window.removeEventListener('scroll', measureNavTarget);
      if (resizeObserver) resizeObserver.disconnect();
      clearTimeout(tBurst);
      clearTimeout(tForm);
      clearTimeout(tDock);
      clearTimeout(tDone);
    };
  }, [prefersReducedMotion]);

  if (stage === 'docked') {
    return null;
  }

  const baseSize = viewport.width < 640 ? 160 : 176;
  const centerX = (viewport.width - baseSize) / 2;
  const centerY = (viewport.height - baseSize) / 2;
  const initialScale = 0.4;
  const initialX = (viewport.width - baseSize * initialScale) / 2;
  const initialY = (viewport.height - baseSize * initialScale) / 2;
  const targetWidth = navCoords?.width || (viewport.width < 640 ? 36 : 44);
  const targetScale = targetWidth / baseSize;
  const targetX = navCoords ? navCoords.left : 24;
  const targetY = navCoords ? navCoords.top : 14;

  // Circular firework burst particles: Navy Blue, Cyan, Teal, Orange, Green
  const brandColors = ['#0f2744', '#0284c7', '#14b8a6', '#10b981', '#f97316', '#38bdf8', '#22c55e'];
  const burstParticles = Array.from({ length: 28 }).map((_, i) => {
    const angle = (i * 360) / 28;
    const rad = (angle * Math.PI) / 180;
    const dist = 115 + (i % 3) * 35;
    return {
      id: i,
      x: Math.cos(rad) * dist,
      y: Math.sin(rad) * dist,
      color: brandColors[i % brandColors.length],
      size: 5 + (i % 4) * 2.5,
    };
  });

  return (
    <AnimatePresence>
      <motion.div
        key="brand-logo-animation-overlay"
        initial={{ opacity: 1 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[99999] pointer-events-none select-none flex items-center justify-center overflow-hidden"
      >
        {/* Soft Modern Tech Backdrop */}
        <motion.div
          animate={{ opacity: stage === 'docking' ? 0 : 1 }}
          transition={{ duration: 0.55, ease: 'easeInOut' }}
          className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        {/* Dynamic Ambient Energy Halo */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{
            scale: stage === 'logo_formed' ? 1.2 : [0.5, 1, 0.8],
            opacity: stage === 'docking' ? 0 : 0.35,
          }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-emerald-500/25 via-teal-400/20 to-sky-500/25 blur-3xl pointer-events-none"
        />

        {/* Skip Animation Pill */}
        <motion.button
          type="button"
          onClick={handleComplete}
          animate={{ opacity: stage === 'docking' ? 0 : 1 }}
          transition={{ duration: 0.25 }}
          className="pointer-events-auto absolute top-5 right-5 sm:top-6 sm:right-6 z-50 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/90 text-xs font-semibold backdrop-blur-md border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm group"
        >
          <span>Skip</span>
          <FastForward className="w-3.5 h-3.5 text-emerald-400 transition-transform group-hover:translate-x-0.5" />
        </motion.button>

        {/* Central Orchestration Area */}
        <div className="relative flex items-center justify-center w-full h-full">

          {/* STAGE 1 — Tablet launch with rapid circular orbital spin */}
          {stage === 'tablet_launch' && (
            <motion.div
              initial={{ scale: 0.15, opacity: 0, rotate: 0 }}
              animate={{
                scale: [0.2, 1.15, 1],
                opacity: [0.6, 1, 1],
                rotate: 1080,
              }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex items-center justify-center"
            >
              {/* Outer Orbiting Light Trails */}
              <div className="absolute w-36 h-36 rounded-full border border-teal-400/40 animate-ping opacity-40" />
              <div className="absolute w-28 h-28 rounded-full border border-sky-400/50 animate-pulse" />

              {/* The Spinning Medicine Tablet / Capsule */}
              <div className="relative w-24 h-24 flex items-center justify-center">
                {/* Orange half */}
                <motion.div
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 0.4, repeat: Infinity, ease: 'linear' }}
                  className="absolute w-6 h-12 -left-1 rounded-l-full bg-gradient-to-b from-orange-400 to-amber-500 shadow-[0_0_20px_rgba(249,115,22,0.85)] border border-white/40"
                />
                {/* Green half */}
                <motion.div
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 0.4, repeat: Infinity, ease: 'linear' }}
                  className="absolute w-6 h-12 -right-1 rounded-r-full bg-gradient-to-b from-emerald-400 to-teal-500 shadow-[0_0_20px_rgba(16,185,129,0.85)] border border-white/40"
                />
                {/* Cross core */}
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-extrabold shadow-[0_0_18px_rgba(2,132,199,0.9)] z-10 border border-white/60">
                  +
                </div>
              </div>
            </motion.div>
          )}

          {/* STAGE 2 — Circular firework burst with particles & trails */}
          {stage === 'circular_burst' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {/* Central Flash Burst */}
              <motion.div
                initial={{ scale: 0.2, opacity: 1 }}
                animate={{ scale: 2.6, opacity: 0 }}
                transition={{ duration: 0.58, ease: 'easeOut' }}
                className="absolute w-44 h-44 rounded-full bg-gradient-to-tr from-cyan-400 via-emerald-300 to-orange-400 blur-xl"
              />

              {/* Circular Burst Particles */}
              {burstParticles.map((p) => (
                <motion.div
                  key={p.id}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{
                    x: p.x,
                    y: p.y,
                    scale: 0.15,
                    opacity: 0,
                  }}
                  transition={{
                    duration: 0.6,
                    ease: [0.12, 0.88, 0.25, 1],
                  }}
                  style={{
                    backgroundColor: p.color,
                    width: p.size,
                    height: p.size,
                    boxShadow: `0 0 12px ${p.color}`,
                  }}
                  className="absolute rounded-full"
                />
              ))}

              {/* Expanding Shockwave Ring */}
              <motion.div
                initial={{ scale: 0.2, opacity: 0.95 }}
                animate={{ scale: 2.8, opacity: 0 }}
                transition={{ duration: 0.62, ease: 'easeOut' }}
                className="absolute w-36 h-36 rounded-full border-2 border-emerald-400"
              />
            </div>
          )}

          {/* STAGE 3 & 4 — Logo Formation and Smooth Flight into Exact Navbar Icon Position */}
          {(stage === 'logo_formed' || stage === 'docking') && (
            <>
              <motion.div
                initial={{
                  x: initialX,
                  y: initialY,
                  scale: initialScale,
                  opacity: 0,
                  rotate: -18,
                  filter: 'brightness(1.6) blur(6px)',
                }}
                animate={
                  stage === 'logo_formed'
                    ? {
                        x: centerX,
                        y: centerY,
                        scale: 1,
                        opacity: 1,
                        rotate: 0,
                        filter: 'brightness(1) blur(0px)',
                        transition: {
                          duration: 0.65,
                          ease: [0.16, 1, 0.3, 1],
                        },
                      }
                    : {
                        x: targetX,
                        y: targetY,
                        scale: targetScale,
                        opacity: 1,
                        rotate: 0,
                        filter: 'brightness(1) blur(0px)',
                        transition: {
                          duration: 0.72,
                          ease: [0.22, 1, 0.36, 1],
                        },
                      }
                }
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  width: baseSize,
                  height: baseSize,
                  transformOrigin: 'top left',
                }}
                className="z-50 pointer-events-none rounded-full overflow-hidden flex items-center justify-center bg-white/95 p-0.5 ring-1 ring-sky-200/70 shadow-[0_12px_36px_rgba(2,132,199,0.35)]"
              >
                <img
                  src="/pharmapulse-icon.png?v=20261129b"
                  alt="PharmaPulse Logo Emblem"
                  className="w-full h-full object-contain object-center select-none"
                  loading="eager"
                  decoding="sync"
                />
              </motion.div>

              {/* Accompanying Brand Name during center formation (positioned independently so it never shifts emblem bounds) */}
              {stage === 'logo_formed' && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: 0.15, duration: 0.4 }}
                  style={{
                    position: 'fixed',
                    top: centerY + baseSize + 16,
                    left: 0,
                    right: 0,
                  }}
                  className="z-50 pointer-events-none flex flex-col items-center text-center"
                >
                  <span className="text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow-md">
                    Pharma<span className="text-emerald-400">Pulse</span>
                  </span>
                  <span className="text-xs uppercase font-bold tracking-widest text-emerald-300/80 mt-1">
                    Smart Medicine Logistics
                  </span>
                </motion.div>
              )}
            </>
          )}

        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default LogoAssemblyHero;
