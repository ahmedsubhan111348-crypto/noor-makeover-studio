import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Expand,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { useSalon } from '../context/SalonContext';
import { GALLERY_CATEGORIES } from '../data/seedData';
import { buildServiceWhatsAppUrl } from '../lib/whatsapp';
import type { GalleryCategory, GalleryItem } from '../types';

function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  title,
}: {
  beforeUrl: string;
  afterUrl: string;
  title: string;
}) {
  const [split, setSplit] = useState(50);

  return (
    <div className="relative h-full w-full overflow-hidden select-none bg-[#FCE1E8]">
      <img
        src={afterUrl}
        alt={`${title} after transformation`}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
      >
        <img
          src={beforeUrl}
          alt={`${title} before transformation`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </div>

      {/* Glossy rose-coral divider line with squircle glass-shine handle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 w-[2px] noor-gradient-bg shadow-[0_0_16px_rgba(232,62,117,0.55)]"
        style={{ left: `${split}%` }}
      >
        <div className="noor-icon-squircle-accent absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center text-white">
          <SlidersHorizontal className="h-4 w-4" />
        </div>
      </div>

      <span className="pointer-events-none absolute top-3.5 left-3.5 font-subheading text-[11px] font-bold tracking-[0.14em] uppercase text-[#391725] bg-[#FFF7F4]/88 backdrop-blur-md border border-[#F5A2BC]/50 px-2.5 py-1 rounded">
        Before
      </span>
      <span className="pointer-events-none absolute top-3.5 right-3.5 font-subheading text-[11px] font-bold tracking-[0.14em] uppercase text-white noor-gradient-bg px-2.5 py-1 rounded">
        After
      </span>

      <input
        type="range"
        min={5}
        max={95}
        value={split}
        onChange={(e) => setSplit(Number(e.target.value))}
        aria-label={`Slide to compare before and after for ${title}`}
        className="absolute inset-0 h-full w-full opacity-0 cursor-ew-resize"
      />
    </div>
  );
}

function GalleryPinCard({
  item,
  onOpen,
}: {
  item: GalleryItem;
  onOpen: (item: GalleryItem) => void;
}) {
  const [failed, setFailed] = useState(false);

  const aspectClass =
    item.aspectRatio === 'portrait'
      ? 'aspect-[3/4]'
      : item.aspectRatio === 'square'
        ? 'aspect-square'
        : 'aspect-[4/3]';

  return (
    <motion.figure
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      className="break-inside-avoid mb-6 group relative overflow-hidden bg-white rounded-xl p-2.5 border border-[#F5A2BC]/45 shadow-[0_18px_40px_-24px_rgba(57,23,37,0.22)] hover:border-[#E83E75]/60 hover:shadow-[0_26px_54px_-22px_rgba(232,62,117,0.28)] transition-all duration-300"
    >
      <div className={`relative overflow-hidden rounded-lg bg-[#FFF7F4] ${aspectClass}`}>
        {item.isBeforeAfter && item.beforeImageUrl ? (
          <BeforeAfterSlider
            beforeUrl={item.beforeImageUrl}
            afterUrl={item.imageUrl}
            title={item.title}
          />
        ) : !failed ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            onClick={() => onOpen(item)}
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06] cursor-pointer"
          />
        ) : (
          <div
            className="h-full w-full flex flex-col items-center justify-center p-6 text-center"
            style={{
              background: 'linear-gradient(155deg, #FCE1E8 0%, #FFF7F4 65%, #E9BFA2 100%)',
            }}
          >
            <p className="font-display text-2xl font-bold text-[#391725] mb-1">
              {item.title}
            </p>
            <p className="text-xs text-[#825A6A]">{item.category}</p>
          </div>
        )}

        {/* Squircle Glass-Shine Full-Screen Expand Icon */}
        <button
          type="button"
          onClick={() => onOpen(item)}
          aria-label={`View ${item.title} full screen`}
          className="noor-icon-squircle absolute top-3.5 right-3.5 h-10 w-10 text-[#391725] hover:text-[#E83E75] flex items-center justify-center opacity-90 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
        >
          <Expand className="h-4 w-4" />
        </button>
      </div>

      {/* Crisp Editorial Pinterest Caption beneath the frame */}
      <figcaption className="px-2 pt-4 pb-2">
        <div className="flex items-center gap-2 font-subheading text-[11px] font-bold tracking-[0.14em] uppercase text-[#825A6A] mb-1">
          <span className="text-[#E83E75]">{item.category}</span>
          {item.isBeforeAfter && item.beforeImageUrl && (
            <>
              <span aria-hidden="true" className="text-[#E9BFA2]">·</span>
              <span className="text-[#F16B55]">Before / After</span>
            </>
          )}
          {item.isDemo && (
            <>
              <span aria-hidden="true" className="text-[#E9BFA2]">·</span>
              <span>Editorial Preview</span>
            </>
          )}
        </div>
        <h3 className="font-display text-xl sm:text-[22px] font-bold text-[#391725] leading-[1.18] group-hover:text-[#E83E75] transition-colors">
          {item.title}
        </h3>
        {item.caption && (
          <p className="text-xs sm:text-[13px] leading-[1.6] text-[#5C3847] mt-1.5">
            {item.caption}
          </p>
        )}
      </figcaption>
    </motion.figure>
  );
}

export function GallerySection() {
  const { gallery, settings } = useSalon();
  const [activeCategory, setActiveCategory] = useState<'All' | GalleryCategory>('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const whatsappBase = settings.whatsappLink || settings.whatsappNumber;

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All') return gallery;
    return gallery.filter((g) => g.category === activeCategory);
  }, [gallery, activeCategory]);

  const currentIdx = lightboxItem
    ? filteredItems.findIndex((i) => i.id === lightboxItem.id)
    : -1;

  useEffect(() => {
    if (!lightboxItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
      if (e.key === 'ArrowRight' && filteredItems.length > 1) {
        setLightboxItem(filteredItems[(currentIdx + 1) % filteredItems.length]);
      }
      if (e.key === 'ArrowLeft' && filteredItems.length > 1) {
        setLightboxItem(
          filteredItems[(currentIdx - 1 + filteredItems.length) % filteredItems.length],
        );
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [lightboxItem, currentIdx, filteredItems]);

  const goPrevLightbox = () => {
    if (filteredItems.length <= 1 || currentIdx < 0) return;
    setLightboxItem(
      filteredItems[(currentIdx - 1 + filteredItems.length) % filteredItems.length],
    );
  };

  const goNextLightbox = () => {
    if (filteredItems.length <= 1 || currentIdx < 0) return;
    setLightboxItem(filteredItems[(currentIdx + 1) % filteredItems.length]);
  };

  const handleLightboxTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.tagName === 'INPUT') {
      touchStartXRef.current = null;
      return;
    }
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleLightboxTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const dx = endX - touchStartXRef.current;
    const dy = endY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) goNextLightbox();
      else goPrevLightbox();
    }
  };

  return (
    <section
      id="gallery"
      className="relative py-16 sm:py-24 lg:py-32 bg-[#FCE1E8] border-t border-[#F5A2BC]/45 overflow-hidden"
    >
      {/* Subtle creamy sunlit ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-[420px] w-[420px] rounded-full blur-[140px] opacity-60"
        style={{
          background: 'radial-gradient(circle, #FFF7F4 0%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-[-80px] h-[380px] w-[380px] rounded-full blur-[140px] opacity-55"
        style={{
          background: 'radial-gradient(circle, #E9BFA2 0%, transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-8 mb-8 sm:mb-12">
          <div className="max-w-2xl">
            <p className="font-subheading text-xs font-bold tracking-[0.2em] uppercase text-[#E83E75] mb-2.5 sm:mb-3.5">
              02. Visual Lookbook
            </p>
            <h2 className="heading-extrabold text-[clamp(2rem,8.5vw,3.75rem)] leading-[1.04] text-[#391725]">
              The Luxury{' '}
              <span className="noor-gradient-text">Gallery</span>
            </h2>
          </div>

          <p className="max-w-md text-sm sm:text-[15px] leading-[1.68] sm:leading-[1.72] text-[#5C3847]">
            A curated Pinterest-inspired lookbook of bridal makeovers, soft glam, hair
            couture, mehndi &amp; nails, and our sunlit salon sanctuary. Upload real
            studio photography anytime in the Admin Studio.
          </p>
        </div>

        {/* Interactive Category Filter Bar */}
        <div
          role="tablist"
          aria-label="Gallery filter categories"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto snap-x snap-proximity pb-4 sm:pb-5 mb-7 sm:mb-10 border-b border-[#F5A2BC]/60 -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          {GALLERY_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat)}
                className={`min-h-[44px] sm:min-h-[40px] px-4 py-2 font-subheading text-xs sm:text-[13px] font-bold rounded-md transition-all cursor-pointer whitespace-nowrap shrink-0 border snap-start ${
                  active
                    ? 'noor-cta-primary text-white border-transparent'
                    : 'bg-[#FFF7F4]/90 text-[#391725] border-[#F5A2BC]/60 hover:border-[#E83E75] hover:bg-white shadow-sm'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Pinterest-Inspired Masonry Layout */}
        {filteredItems.length === 0 ? (
          <div className="noor-glass rounded-xl p-12 text-center">
            <p className="font-display text-2xl font-bold text-[#391725] mb-2">
              No photographs in {activeCategory} yet
            </p>
            <p className="text-sm text-[#5C3847] mb-6">
              Upload new {activeCategory.toLowerCase()} imagery from the Admin Studio dashboard.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory('All')}
              className="noor-cta-secondary px-5 py-2.5 text-xs uppercase tracking-[0.08em] rounded-md cursor-pointer"
            >
              View Entire Gallery
            </button>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => (
                <GalleryPinCard key={item.id} item={item} onOpen={setLightboxItem} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Bright Frosted Pearl-Blush Full-Screen Lightbox Viewer */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-[80] h-[100dvh] bg-[#FFF7F4]/96 backdrop-blur-2xl flex flex-col justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxItem.title}
            onClick={() => setLightboxItem(null)}
          >
            {/* Top controls */}
            <div
              className="flex items-center justify-between gap-3 max-w-6xl w-full mx-auto shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="font-subheading text-xs font-bold text-[#5C3847] flex items-center gap-2 min-w-0">
                <span className="text-[#E83E75] uppercase tracking-[0.14em] truncate">
                  {lightboxItem.category}
                </span>
                <span aria-hidden="true" className="text-[#E9BFA2]">·</span>
                <span className="tabular-nums whitespace-nowrap">
                  {currentIdx + 1} / {filteredItems.length}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {filteredItems.length > 1 && (
                  <div className="flex sm:hidden items-center gap-1.5">
                    <button
                      type="button"
                      onClick={goPrevLightbox}
                      aria-label="Previous image"
                      className="noor-icon-squircle h-11 w-11 text-[#391725] hover:text-[#E83E75] flex items-center justify-center cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNextLightbox}
                      aria-label="Next image"
                      className="noor-icon-squircle h-11 w-11 text-[#391725] hover:text-[#E83E75] flex items-center justify-center cursor-pointer"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label="Close full-screen preview"
                  className="noor-icon-squircle h-11 w-11 text-[#391725] hover:text-[#E83E75] flex items-center justify-center cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Center frame (swipeable on mobile) */}
            <div
              className="relative flex-1 my-3 sm:my-4 flex items-center justify-center max-w-5xl w-full mx-auto min-h-0"
              onClick={(e) => e.stopPropagation()}
              onTouchStart={handleLightboxTouchStart}
              onTouchEnd={handleLightboxTouchEnd}
            >
              {filteredItems.length > 1 && (
                <button
                  type="button"
                  onClick={goPrevLightbox}
                  aria-label="Previous image"
                  className="hidden sm:flex noor-icon-squircle absolute left-0 -translate-x-14 h-12 w-12 text-[#391725] hover:text-[#E83E75] items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}

              <div className="relative max-h-[64dvh] sm:max-h-[68vh] w-full flex items-center justify-center overflow-hidden bg-white p-2 sm:p-2.5 rounded-xl border border-[#F5A2BC]/60 shadow-[0_32px_70px_-24px_rgba(57,23,37,0.22)]">
                {lightboxItem.isBeforeAfter && lightboxItem.beforeImageUrl ? (
                  <div className="w-full h-[54dvh] sm:h-[60vh] rounded-lg overflow-hidden">
                    <BeforeAfterSlider
                      beforeUrl={lightboxItem.beforeImageUrl}
                      afterUrl={lightboxItem.imageUrl}
                      title={lightboxItem.title}
                    />
                  </div>
                ) : (
                  <img
                    src={lightboxItem.imageUrl}
                    alt={lightboxItem.title}
                    referrerPolicy="no-referrer"
                    className="max-h-[60dvh] sm:max-h-[64vh] w-auto max-w-full object-contain rounded-lg"
                  />
                )}
              </div>

              {filteredItems.length > 1 && (
                <button
                  type="button"
                  onClick={goNextLightbox}
                  aria-label="Next image"
                  className="hidden sm:flex noor-icon-squircle absolute right-0 translate-x-14 h-12 w-12 text-[#391725] hover:text-[#E83E75] items-center justify-center cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Bottom caption & WhatsApp booking */}
            <div
              className="max-w-5xl w-full mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 pt-3 sm:pt-4 border-t border-[#E9BFA2]/60 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0">
                <h3 className="font-display text-xl sm:text-3xl font-bold text-[#391725] leading-tight">
                  {lightboxItem.title}
                </h3>
                {lightboxItem.caption && (
                  <p className="text-xs sm:text-sm text-[#5C3847] mt-1 max-w-2xl line-clamp-2 sm:line-clamp-none">
                    {lightboxItem.caption}
                  </p>
                )}
              </div>
              <a
                href={buildServiceWhatsAppUrl(
                  `${lightboxItem.title} (${lightboxItem.category})`,
                  whatsappBase,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="noor-cta-primary w-full sm:w-auto min-h-[46px] sm:min-h-[44px] px-5 py-2.5 text-xs tracking-[0.08em] uppercase text-white rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>Book This Look</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
