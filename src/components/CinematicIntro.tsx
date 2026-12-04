import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

interface CinematicIntroProps {
  visible: boolean;
  onComplete: () => void;
}

const BRAND_WORDS = ['NOOR', 'MAKEOVER', 'STUDIO'];

export function CinematicIntro({ visible, onComplete }: CinematicIntroProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) {
      setExiting(false);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      onComplete();
      return;
    }

    const exitTimer = window.setTimeout(() => setExiting(true), 2350);
    const doneTimer = window.setTimeout(() => onComplete(), 3000);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [visible, onComplete]);

  const handleSkip = () => {
    setExiting(true);
    window.setTimeout(() => onComplete(), 260);
  };

  let charIndex = 0;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="noor-cinematic-intro"
          initial={{ opacity: 1 }}
          animate={{ opacity: exiting ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] h-[100dvh] flex flex-col items-center justify-center overflow-hidden bg-[#FFF7F4] px-5 select-none"
          role="dialog"
          aria-modal="true"
          aria-label="Noor Makeover Studio opening animation"
        >
          {/* Luminous silk blush, rose & champagne perfume-campaign light pools */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{
              opacity: exiting ? 0 : [0, 0.9, 0.78],
              scale: exiting ? 1.2 : [0.7, 1.06, 1],
            }}
            transition={{ duration: 2.1, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-[540px] w-[540px] sm:h-[700px] sm:w-[700px] rounded-full blur-[120px]"
            style={{
              background:
                'radial-gradient(circle, rgba(245,162,188,0.68) 0%, rgba(252,225,232,0.75) 44%, rgba(233,191,162,0.4) 72%, transparent 100%)',
            }}
          />

          <motion.div
            initial={{ opacity: 0, x: -50, y: 40 }}
            animate={{ opacity: exiting ? 0 : 0.55, x: 0, y: 0 }}
            transition={{ duration: 1.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute bottom-[-150px] right-[-80px] h-[440px] w-[440px] rounded-full blur-[110px]"
            style={{
              background:
                'radial-gradient(circle, rgba(241,107,85,0.34) 0%, rgba(233,191,162,0.45) 55%, transparent 100%)',
            }}
          />

          {/* Skip Intro button */}
          <button
            type="button"
            onClick={handleSkip}
            className="absolute top-[max(1.25rem,env(safe-area-inset-top))] right-4 sm:top-8 sm:right-10 min-h-[44px] px-4 py-2 font-subheading text-xs font-bold tracking-[0.14em] uppercase text-[#5C3847] hover:text-[#391725] bg-white/85 backdrop-blur-md border border-[#F5A2BC]/60 hover:border-[#E83E75] rounded-md transition-colors cursor-pointer whitespace-nowrap shadow-sm"
          >
            Skip Intro
          </button>

          {/* Center Brand Lockup with letter-by-letter animation */}
          <div className="relative z-10 flex flex-col items-center text-center max-w-4xl">
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: exiting ? 0 : 1, opacity: exiting ? 0 : 1 }}
              transition={{ duration: 0.85, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="h-[1.5px] w-24 sm:w-32 noor-gradient-line mb-8 origin-center"
            />

            <h1
              className="heading-extrabold flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-6 gap-y-1 text-[clamp(1.55rem,7.2vw,4.15rem)] tracking-[0.08em] sm:tracking-[0.1em] leading-[1.08]"
              aria-label="NOOR MAKEOVER STUDIO"
            >
              {BRAND_WORDS.map((word, wIdx) => (
                <span key={word} className="inline-flex">
                  {word.split('').map((letter) => {
                    const delay = 0.2 + charIndex * 0.036;
                    charIndex += 1;
                    const isFirstWord = wIdx === 0;
                    return (
                      <motion.span
                        key={`${word}-${charIndex}`}
                        initial={{ opacity: 0, y: 24, filter: 'blur(7px)' }}
                        animate={{
                          opacity: exiting ? 0 : 1,
                          y: exiting ? -12 : 0,
                          filter: 'blur(0px)',
                        }}
                        transition={{
                          duration: 0.68,
                          delay: exiting ? 0 : delay,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={isFirstWord ? 'noor-gradient-text' : 'text-[#391725]'}
                      >
                        {letter}
                      </motion.span>
                    );
                  })}
                </span>
              ))}
            </h1>

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: exiting ? 0 : 1, opacity: exiting ? 0 : 1 }}
              transition={{ duration: 0.9, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="h-[1.5px] w-48 sm:w-72 noor-gradient-line my-7 origin-center"
            />

            <motion.p
              initial={{ opacity: 0, y: 10, letterSpacing: '0.3em' }}
              animate={{
                opacity: exiting ? 0 : 1,
                y: exiting ? -6 : 0,
                letterSpacing: '0.24em',
              }}
              transition={{ duration: 0.8, delay: 1.08, ease: [0.16, 1, 0.3, 1] }}
              className="font-subheading text-[11px] sm:text-xs font-bold text-[#6C4253] uppercase"
            >
              WHERE BEAUTY BECOMES AN ART.
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
