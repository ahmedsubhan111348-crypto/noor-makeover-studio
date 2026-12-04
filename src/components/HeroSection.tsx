import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { STUDIO_IMAGES } from '../data/seedData';
import { MagneticButton } from './MagneticButton';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  onOpenBooking: (serviceName?: string) => void;
}

export function HeroSection({ onOpenBooking }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const mainPhotoRef = useRef<HTMLDivElement>(null);
  const floatPhotoRef = useRef<HTMLDivElement>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [detailImgFailed, setDetailImgFailed] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const mainPhoto = mainPhotoRef.current;
    const floatPhoto = floatPhotoRef.current;
    if (!section || !mainPhoto) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.to(mainPhoto, {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
      if (floatPhoto) {
        gsap.to(floatPhoto, {
          yPercent: -12,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, section);

    return () => ctx.revert();
  }, []);

  const scrollToServices = () => {
    const el = document.getElementById('services');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative min-h-[92vh] lg:min-h-screen w-full overflow-hidden bg-[#FFF7F4] pt-28 pb-16 sm:pt-32 sm:pb-24 lg:py-28 flex items-center"
    >
      {/* Soft luminous blush pink & champagne ambient glows (zero harsh neon) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-[-80px] h-[540px] w-[540px] rounded-full blur-[130px] opacity-65 animate-float-slow"
        style={{
          background:
            'radial-gradient(circle, rgba(252,225,232,0.95) 0%, rgba(245,162,188,0.48) 45%, transparent 74%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-140px] left-[-100px] h-[460px] w-[460px] rounded-full blur-[130px] opacity-55 animate-float-alt"
        style={{
          background:
            'radial-gradient(circle, rgba(233,191,162,0.55) 0%, rgba(252,225,232,0.5) 48%, transparent 76%)',
        }}
      />

      {/* Delicate champagne silk contour line */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        fill="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="noorLightRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E9BFA2" stopOpacity="0" />
            <stop offset="35%" stopColor="#E9BFA2" stopOpacity="0.65" />
            <stop offset="65%" stopColor="#F5A2BC" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#F16B55" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-80 760 C 280 650, 520 340, 920 180 C 1180 76, 1340 120, 1540 50"
          stroke="url(#noorLightRibbon)"
          strokeWidth="1.25"
        />
      </svg>

      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Editorial Typography Column */}
          <div className="lg:col-span-6 xl:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-3 font-subheading text-xs sm:text-[13px] font-bold tracking-[0.16em] uppercase text-[#825A6A] mb-6"
            >
              <span className="h-[1.5px] w-9 noor-gradient-bg" aria-hidden="true" />
              <span>Noor Makeover Studio</span>
              <span aria-hidden="true" className="text-[#E83E75]">·</span>
              <span>Pakistan</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.78, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="heading-extrabold text-[#391725] text-[clamp(2.9rem,5.8vw,5.4rem)] leading-[0.98] mb-7"
            >
              Beauty Is{' '}
              <span className="block noor-gradient-text pb-1">
                Your Power.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl text-[15px] sm:text-base lg:text-[17px] leading-[1.75] text-[#5C3847] mb-10"
            >
              Discover your beauty. Define your confidence. Experience the art of
              transformation at Noor Makeover Studio.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center gap-4"
            >
              <MagneticButton>
                <button
                  type="button"
                  onClick={() => onOpenBooking('Bridal Makeup')}
                  className="noor-cta-primary min-h-[50px] px-7 py-3.5 text-xs sm:text-[13px] tracking-[0.09em] uppercase text-white rounded-md inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Book Your Appointment</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </MagneticButton>

              <MagneticButton strength={0.16}>
                <button
                  type="button"
                  onClick={scrollToServices}
                  className="noor-cta-secondary min-h-[50px] px-7 py-3.5 text-xs sm:text-[13px] tracking-[0.09em] uppercase rounded-md inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Explore Our Services</span>
                </button>
              </MagneticButton>
            </motion.div>

            {/* Unboxed luxury discipline strip */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.85, delay: 0.42 }}
              className="mt-12 pt-6 border-t border-[#E9BFA2]/60 flex flex-wrap items-center gap-x-4 gap-y-2 font-subheading text-xs font-bold text-[#6E4757]"
            >
              <span>Bridal &amp; Soft Glam</span>
              <span aria-hidden="true" className="text-[#E83E75]">·</span>
              <span>Hair Couture</span>
              <span aria-hidden="true" className="text-[#F16B55]">·</span>
              <span>Skincare Sanctuary</span>
              <span aria-hidden="true" className="text-[#E9BFA2]">·</span>
              <span>Nails &amp; Mehndi</span>
            </motion.div>
          </div>

          {/* Right Layered Editorial Image Composition */}
          <div className="lg:col-span-6 xl:col-span-6 relative lg:pl-8">
            <div className="relative mx-auto max-w-[540px] lg:max-w-none">
              {/* Soft blush halo panel behind main portrait */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -top-5 -right-5 bottom-8 left-12 bg-[#FCE1E8] border border-[#E9BFA2]/60"
              />

              {/* Primary Tall Bridal Portrait */}
              <motion.div
                ref={mainPhotoRef}
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.85, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 overflow-hidden bg-[#FCE1E8] border border-white shadow-[0_32px_70px_-28px_rgba(57,23,37,0.28)] aspect-[4/5] sm:ml-10 will-change-transform"
              >
                {!heroImgFailed ? (
                  <img
                    src={STUDIO_IMAGES.heroBridal}
                    alt="Radiant Pakistani bridal makeup campaign portrait at Noor Makeover Studio"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div
                    className="h-full w-full"
                    style={{
                      background:
                        'linear-gradient(155deg, #FCE1E8 0%, #FFF7F4 55%, #E9BFA2 100%)',
                    }}
                  />
                )}
                {/* Soft sunlit champagne bottom vignette for caption */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#391725]/40 to-transparent"
                />
                <p className="absolute bottom-4 right-5 font-subheading text-[11px] font-bold tracking-[0.16em] uppercase text-white/95">
                  Signature Bridal Atelier
                </p>
              </motion.div>

              {/* Secondary Layered Floating Cosmetic Still-Life Frame */}
              <motion.div
                ref={floatPhotoRef}
                initial={{ opacity: 0, x: -20, y: 24 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.85, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
                className="hidden sm:block absolute -bottom-6 left-0 z-20 w-[44%] max-w-[235px] bg-[#FFF7F4] p-2 border border-[#E9BFA2]/70 shadow-[0_24px_50px_-18px_rgba(57,23,37,0.24)] will-change-transform"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#FCE1E8]">
                  {!detailImgFailed ? (
                    <img
                      src={STUDIO_IMAGES.heroCosmetics}
                      alt="Glossy rose lip oil, champagne compact mirror, and blush peonies on travertine"
                      referrerPolicy="no-referrer"
                      onError={() => setDetailImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full bg-[#FCE1E8]" />
                  )}
                </div>
                <p className="pt-2 pb-0.5 px-1 font-subheading text-[10px] font-bold tracking-[0.14em] uppercase text-[#5C3847]">
                  Curated Luxury Formulations
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet scroll cue with squircle glass-shine icon */}
      <button
        type="button"
        onClick={scrollToServices}
        aria-label="Scroll to services"
        className="hidden lg:inline-flex items-center gap-3 absolute bottom-7 right-10 z-10 font-subheading text-xs font-bold tracking-[0.16em] uppercase text-[#6E4757] hover:text-[#391725] transition-colors cursor-pointer"
      >
        <span>Scroll</span>
        <span className="noor-icon-squircle h-9 w-9 inline-flex items-center justify-center text-[#E83E75]">
          <ArrowDown className="h-4 w-4" />
        </span>
      </button>
    </section>
  );
}
