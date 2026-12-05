import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Sparkles, ArrowRight, FastForward } from 'lucide-react';

/**
 * PharmaPulse Animated Logo Intro Component
 * 
 * Animation Sequence (Cinematic Startup):
 * - 0–300 ms: Clean, subtle gradient background fade-in
 * - 300–1000 ms: Logo rapidly enters from distance (scale + motion blur + optical trail effect)
 * - 1000–1500 ms: Smooth deceleration and settle with gentle pulse/bounce in center
 * - 1500–2000 ms: Hold logo with radiant energy glow
 * - 2000–2600 ms: Smooth cinematic transition toward the header/navbar corner position
 * - 2600–3000 ms: Seamless handoff revealing the full application content
 * 
 * Features:
 * - Session-gated via sessionStorage ('pharmapulse_intro_seen')
 * - Instant Skip option
 * - Respects prefers-reduced-motion accessibility
 * - Non-destructive: overlays with zero layout shift
 */
export const LogoIntro = ({ onComplete }) => {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState('entering'); // 'entering' -> 'settled' -> 'holding' -> 'transitioning' -> 'complete'
  const [isSkipped, setIsSkipped] = useState(false);

  useEffect(() => {
    // If user prefers reduced motion, complete almost immediately
    if (prefersReducedMotion) {
      const timer = setTimeout(() => {
        handleFinish();
      }, 500);
      return () => clearTimeout(timer);
    }

    // Sequence Timers matching requested timeline
    const t1 = setTimeout(() => {
      setPhase('settled');
    }, 1000);

    const t2 = setTimeout(() => {
      setPhase('holding');
    }, 1500);

    const t3 = setTimeout(() => {
      setPhase('transitioning');
    }, 2000);

    const t4 = setTimeout(() => {
      handleFinish();
    }, 2800);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [prefersReducedMotion]);

  const handleFinish = () => {
    try {
      sessionStorage.setItem('pharmapulse_intro_seen', 'true');
    } catch (e) {
      // safe fallback if storage unavailable
    }
    setPhase('complete');
    if (onComplete) onComplete();
  };

  const handleSkip = () => {
    setIsSkipped(true);
    handleFinish();
  };

  if (phase === 'complete' || isSkipped) {
    return null;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key="pharmapulse-intro-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.5, ease: 'easeInOut' } }}
        className="fixed inset-0 z-[99999] flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-[#0a192f] to-[#062024] select-none"
        style={{ pointerEvents: 'auto' }}
      >
        {/* Ambient Radial Glow & Grid Background */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Subtle Grid Backdrop */}
          <div 
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, #10b981 1px, transparent 0)',
              backgroundSize: '36px 36px',
            }}
          />

          {/* Dynamic Light Energy Spotlights */}
          <motion.div
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{
              scale: phase === 'transitioning' ? 0.6 : [0.6, 1.15, 0.95],
              opacity: phase === 'transitioning' ? 0.15 : [0.2, 0.45, 0.35],
            }}
            transition={{ duration: 1.8, ease: 'easeOut' }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] rounded-full bg-gradient-to-tr from-emerald-500/30 via-teal-400/20 to-sky-500/25 blur-3xl"
          />

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: phase === 'holding' ? 0.4 : 0.15 }}
            transition={{ duration: 0.6 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full bg-emerald-400/20 blur-2xl"
          />

          {/* Electrocardiogram Heartbeat Wave Ambient Line */}
          <div className="absolute top-1/2 left-0 right-0 -translate-y-1/2 h-[1px] bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent pointer-events-none" />
        </div>

        {/* Skip Animation Button */}
        <motion.button
          type="button"
          onClick={handleSkip}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.4 }}
          className="absolute top-6 right-6 sm:top-8 sm:right-8 z-20 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white border border-white/15 text-xs font-semibold backdrop-blur-md transition-all flex items-center gap-1.5 cursor-pointer shadow-sm group"
        >
          <span>Skip Intro</span>
          <FastForward className="w-3.5 h-3.5 text-emerald-400 transition-transform group-hover:translate-x-0.5" />
        </motion.button>

        {/* Central Moving Logo Container */}
        <div className="relative z-10 flex flex-col items-center justify-center">
          <motion.div
            initial={
              prefersReducedMotion
                ? { scale: 1, opacity: 1, y: 0 }
                : {
                    scale: 0.08,
                    opacity: 0,
                    z: -800,
                    y: 120,
                    filter: 'blur(16px) brightness(1.8)',
                  }
            }
            animate={
              prefersReducedMotion
                ? { scale: 1, opacity: 1, y: 0 }
                : phase === 'entering'
                ? {
                    scale: [0.08, 1.12, 1],
                    opacity: [0, 0.9, 1],
                    y: [120, -10, 0],
                    filter: [
                      'blur(16px) brightness(2)',
                      'blur(3px) brightness(1.2)',
                      'blur(0px) brightness(1)',
                    ],
                    transition: {
                      duration: 0.95,
                      times: [0, 0.75, 1],
                      ease: [0.16, 1, 0.3, 1], // high-speed easeOutQuint cinematic curve
                    },
                  }
                : phase === 'settled' || phase === 'holding'
                ? {
                    scale: 1,
                    opacity: 1,
                    y: 0,
                    filter: 'blur(0px) brightness(1)',
                    transition: {
                      duration: 0.5,
                      ease: 'easeInOut',
                    },
                  }
                : phase === 'transitioning'
                ? {
                    // Smooth glide towards top-left navbar destination
                    scale: 0.32,
                    x: '-38vw',
                    y: '-42vh',
                    opacity: 0.85,
                    filter: 'blur(0.5px)',
                    transition: {
                      duration: 0.75,
                      ease: [0.25, 0.8, 0.25, 1],
                    },
                  }
                : {
                    opacity: 0,
                  }
            }
            className="relative flex items-center justify-center"
          >
            {/* Speed Light Trail & Radiant Halo behind the logo */}
            {phase === 'entering' && (
              <motion.div
                initial={{ opacity: 0.8, scaleX: 1.8, scaleY: 0.6 }}
                animate={{ opacity: 0, scaleX: 1, scaleY: 1 }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="absolute inset-0 -m-8 bg-gradient-to-r from-emerald-400/40 via-teal-300/30 to-sky-400/40 blur-xl rounded-full pointer-events-none"
              />
            )}

            {/* Glowing Ring Ripple on Settle */}
            {(phase === 'settled' || phase === 'holding') && (
              <motion.div
                initial={{ scale: 0.85, opacity: 0.7 }}
                animate={{ scale: 1.25, opacity: 0 }}
                transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 -m-4 rounded-3xl border border-emerald-400/40 pointer-events-none"
              />
            )}

            {/* Exact Original Logo Image (Untouched, Uncropped, Exact Aspect) */}
            <div className="relative p-2 sm:p-4 rounded-3xl bg-white/5 backdrop-blur-sm border border-white/10 shadow-2xl shadow-emerald-500/20">
              <img
                src="/pharmapulse-logo.png?v=20261129b"
                alt="PharmaPulse"
                className="w-64 sm:w-80 md:w-96 max-w-[85vw] h-auto object-contain rounded-2xl drop-shadow-[0_15px_30px_rgba(16,185,129,0.35)]"
                loading="eager"
                decoding="sync"
              />
            </div>
          </motion.div>

          {/* Cinematic Tagline / Pulse Text */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={
              phase === 'transitioning'
                ? { opacity: 0, y: -20, transition: { duration: 0.35 } }
                : phase === 'settled' || phase === 'holding'
                ? { opacity: 1, y: 0, transition: { duration: 0.5, delay: 0.1 } }
                : { opacity: 0 }
            }
            className="mt-6 flex flex-col items-center text-center space-y-1.5"
          >
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold tracking-widest uppercase">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>Next-Gen Healthcare Logistics</span>
            </div>
            <p className="text-xs text-slate-400 tracking-wider font-medium">
              Medicine Inventory • FEFO Waste Reduction • AI Forecasting
            </p>
          </motion.div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
export default LogoIntro;
