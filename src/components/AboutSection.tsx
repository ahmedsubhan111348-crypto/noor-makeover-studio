import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Crown,
  Gem,
  Heart,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSalon } from '../context/SalonContext';
import { STUDIO_IMAGES, WHY_CHOOSE_US_PILLARS } from '../data/seedData';

gsap.registerPlugin(ScrollTrigger);

interface AboutSectionProps {
  onOpenBooking: (serviceName?: string) => void;
}

const PILLAR_ICONS = [Sparkles, UserCheck, Gem, ShieldCheck, Crown, Heart];

export function AboutSection({ onOpenBooking }: AboutSectionProps) {
  const { settings } = useSalon();
  const imageWrapRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const wrap = imageWrapRef.current;
    const img = imgRef.current;
    if (!wrap || !img) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(max-width: 767px)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        img,
        { scale: 1.1, yPercent: -4 },
        {
          scale: 1.02,
          yPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: wrap,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    }, wrap);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      className="relative py-16 sm:py-24 lg:py-32 bg-[#FFF7F4] border-t border-[#E9BFA2]/50 overflow-hidden"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        {/* Editorial Brand Story Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-14 items-stretch mb-16 sm:mb-24 lg:mb-32">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col justify-between gap-8"
          >
            <div>
              <p className="font-subheading text-xs font-bold tracking-[0.2em] uppercase text-[#E83E75] mb-4">
                03. About The Studio
              </p>
              <h2 className="heading-extrabold text-[clamp(2.2rem,3.9vw,3.45rem)] leading-[1.06] text-[#391725] mb-7">
                {settings.aboutHeading || 'The Art of Making You Feel Beautiful.'}
              </h2>
              <p className="text-[15px] sm:text-base leading-[1.8] text-[#5C3847] mb-5">
                {settings.aboutDescription ||
                  'At Noor Makeover Studio, we believe beauty is an expression of confidence, individuality and elegance. Our mission is to make every woman feel special through professional beauty services and unforgettable transformations.'}
              </p>
              <p className="text-sm sm:text-[15px] leading-[1.75] text-[#7A5363]">
                Designed exclusively for women across Pakistan, our sunlit sanctuary pairs
                international editorial artistry with calm, unhurried hospitality — from
                quiet weekday skincare rituals to multi-day bridal journeys.
              </p>
            </div>

            <div className="pt-6 border-t border-[#E9BFA2]/60 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-[#825A6A]">
                <span className="font-subheading text-[#391725] font-bold block mb-0.5">
                  Exclusively For Women
                </span>
                <span>Private · Hygienic · By Appointment</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenBooking('Bridal Consultation')}
                className="noor-cta-primary w-full sm:w-auto min-h-[46px] sm:min-h-[42px] px-5 py-2.5 text-xs tracking-[0.08em] uppercase text-white rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Reserve Consultation</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          </motion.div>

          <div
            ref={imageWrapRef}
            className="lg:col-span-7 relative bg-white p-2 sm:p-3 rounded-xl border border-[#E9BFA2]/70 shadow-[0_28px_60px_-28px_rgba(57,23,37,0.22)] min-h-[270px] sm:min-h-[450px] flex"
          >
            <div className="relative flex-1 overflow-hidden rounded-lg bg-[#FCE1E8]">
              {!imgError ? (
                <img
                  ref={imgRef}
                  src={STUDIO_IMAGES.salonInterior}
                  alt="Sunlit Noor Makeover Studio interior with arched champagne-gold mirrors and blush velvet chairs"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover will-change-transform"
                />
              ) : (
                <div
                  className="h-full w-full"
                  style={{
                    background:
                      'linear-gradient(155deg, #FCE1E8 0%, #FFF7F4 60%, #E9BFA2 100%)',
                  }}
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#391725]/55 via-[#391725]/15 to-transparent"
              />
              <div className="absolute bottom-5 left-6 right-6">
                <p className="font-subheading text-[11px] font-bold tracking-[0.18em] uppercase text-[#FCE1E8] mb-0.5">
                  Studio Philosophy
                </p>
                <p className="font-display text-xl sm:text-2xl font-bold text-white">
                  Where beauty becomes an art.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Why Choose Us — 6 Luminous Glass Pillars with Squircle Glass-Shine Icons */}
        <div className="pt-12 sm:pt-16 border-t border-[#E9BFA2]/55">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 mb-9 sm:mb-14">
            <div className="max-w-xl">
              <p className="font-subheading text-xs font-bold tracking-[0.2em] uppercase text-[#E83E75] mb-2.5 sm:mb-3">
                04. Why Choose Us
              </p>
              <h2 className="heading-extrabold text-[clamp(1.85rem,7.8vw,3.2rem)] leading-[1.08] text-[#391725]">
                Crafted Around{' '}
                <span className="noor-gradient-text">Your Confidence</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-[1.72] text-[#5C3847]">
              Six foundational standards guiding every bridal dressing, haircut, facial,
              and finishing touch inside our studio.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {WHY_CHOOSE_US_PILLARS.map((pillar, idx) => {
              const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
              return (
                <motion.div
                  key={pillar.number}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.5,
                    delay: idx * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="group noor-glass noor-glass-hover rounded-xl p-5 sm:p-8 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-6">
                      <span className="noor-icon-squircle h-12 w-12 inline-flex items-center justify-center text-[#E83E75]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-display text-2xl font-bold text-[#E9BFA2] group-hover:text-[#E83E75] transition-colors tabular-nums">
                        {pillar.number}.
                      </span>
                    </div>
                    <h3 className="font-display text-xl sm:text-[22px] font-bold text-[#391725] mb-3">
                      {pillar.title}
                    </h3>
                    <p className="text-sm leading-[1.72] text-[#5C3847]">
                      {pillar.description}
                    </p>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-[1.5px] w-10 noor-gradient-bg mt-6 transition-all duration-300 group-hover:w-20"
                  />
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
