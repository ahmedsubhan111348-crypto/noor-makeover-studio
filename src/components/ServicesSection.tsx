import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, MessageCircle, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSalon } from '../context/SalonContext';
import { SERVICE_CATEGORIES, type CategoryMeta } from '../data/seedData';
import { buildServiceWhatsAppUrl } from '../lib/whatsapp';
import type { ServiceCategory, ServiceItem } from '../types';

interface ServicesSectionProps {
  onOpenBooking: (serviceName?: string) => void;
}

type CategoryFilter = 'ALL' | ServiceCategory;

function CategoryArtPanel({ meta }: { meta: CategoryMeta }) {
  const [imgError, setImgError] = useState(false);

  if (meta.imageUrl && !imgError) {
    return (
      <div className="relative overflow-hidden bg-[#FCE1E8] aspect-[16/10] lg:aspect-auto lg:h-full min-h-[250px]">
        <img
          src={meta.imageUrl}
          alt={meta.imageAlt || meta.headline}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#391725]/45 to-transparent"
        />
        <span className="absolute bottom-4 left-5 font-subheading text-[11px] font-bold tracking-[0.16em] uppercase text-white">
          Atelier {meta.index} · {meta.label}
        </span>
      </div>
    );
  }

  // Sunlit champagne & blush liquid-silk SVG artwork for categories without duplicate photos
  const gradId = `noorCatSilkLight-${meta.key}`;
  const isOrange = meta.accentStyle === 'orange';

  return (
    <div className="relative overflow-hidden bg-[#FCE1E8]/70 min-h-[250px] lg:h-full flex items-end p-7 border-b lg:border-b-0 lg:border-r border-[#F5A2BC]/45">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isOrange
            ? 'radial-gradient(circle at 78% 22%, rgba(233,191,162,0.75), rgba(241,107,85,0.22) 45%, rgba(255,247,244,0.85) 85%)'
            : 'radial-gradient(circle at 26% 24%, rgba(245,162,188,0.72), rgba(252,225,232,0.5) 48%, rgba(255,247,244,0.9) 85%)',
        }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 600 400"
        fill="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E83E75" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#E9BFA2" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#F16B55" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <path
          d="M-40 320 C 120 260, 180 60, 360 110 C 490 146, 520 40, 640 20"
          stroke={`url(#${gradId})`}
          strokeWidth="1.6"
        />
        <path
          d="M-20 370 C 160 300, 230 120, 400 175 C 510 210, 560 110, 650 80"
          stroke={`url(#${gradId})`}
          strokeWidth="1.1"
          strokeOpacity="0.65"
        />
        <ellipse
          cx={isOrange ? '420' : '210'}
          cy="170"
          rx="145"
          ry="92"
          transform={isOrange ? 'rotate(-18 420 170)' : 'rotate(22 210 170)'}
          stroke={`url(#${gradId})`}
          strokeWidth="1"
          strokeOpacity="0.55"
        />
      </svg>
      <div className="relative z-10">
        <p className="heading-extrabold text-5xl noor-gradient-text leading-none mb-2">
          {meta.index}
        </p>
        <p className="font-subheading text-xs font-bold tracking-[0.14em] uppercase text-[#5C3847]">
          {meta.label} Menu · Bespoke Care
        </p>
      </div>
    </div>
  );
}

function ServiceCard({
  service,
  indexNumber,
  whatsappBase,
  onInquire,
}: {
  service: ServiceItem;
  indexNumber: number;
  whatsappBase: string;
  onInquire: (serviceName: string) => void;
}) {
  const [customImgError, setCustomImgError] = useState(false);
  const waUrl = buildServiceWhatsAppUrl(service.title, whatsappBase);
  const hasCustomImage = Boolean(service.imageUrl && !customImgError);
  const displayIndex = String(indexNumber).padStart(2, '0');

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="group noor-glass noor-glass-hover rounded-lg overflow-hidden flex flex-col justify-between h-full"
    >
      <div>
        {hasCustomImage && (
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#FCE1E8] border-b border-[#F5A2BC]/35">
            <img
              src={service.imageUrl}
              alt={service.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setCustomImgError(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          </div>
        )}

        <div className="p-4.5 sm:p-6 pb-4 sm:pb-5">
          {/* Unboxed clean metadata line (zero pills) */}
          <div className="flex items-center justify-between gap-2.5 font-subheading text-xs font-bold text-[#825A6A] mb-3">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="tabular-nums text-[#E83E75]">{displayIndex}.</span>
              <span className="truncate">
                {SERVICE_CATEGORIES.find((c) => c.key === service.category)?.label ?? service.category}
              </span>
              {service.featured && (
                <>
                  <span aria-hidden="true" className="text-[#E9BFA2]">·</span>
                  <span className="text-[#F16B55] whitespace-nowrap">Signature</span>
                </>
              )}
            </div>
            {service.duration && (
              <span className="tabular-nums font-semibold text-[#825A6A] whitespace-nowrap shrink-0">
                {service.duration}
              </span>
            )}
          </div>

          <h3 className="font-display text-[20px] sm:text-[24px] font-bold text-[#391725] leading-[1.18] group-hover:text-[#E83E75] transition-colors mb-2">
            {service.title}
          </h3>

          <p className="text-[13.5px] sm:text-[14px] leading-[1.64] sm:leading-[1.68] text-[#5C3847]">
            {service.description}
          </p>
        </div>
      </div>

      {/* Price baseline + booking actions */}
      <div className="px-4.5 pb-4.5 pt-3.5 sm:px-6 sm:pb-6 sm:pt-4 border-t border-[#F5A2BC]/35 bg-[#FFFBF9]/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          {service.priceLabel.trim() ? (
            <span className="font-subheading text-sm font-bold text-[#391725] tabular-nums block truncate">
              {service.priceLabel}
            </span>
          ) : (
            <span className="text-xs text-[#825A6A] block truncate">
              Price on inquiry
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onInquire(service.title)}
            className="min-h-[42px] sm:min-h-[38px] px-3 py-2 sm:py-1.5 font-subheading text-xs font-bold text-[#391725] hover:text-[#E83E75] bg-white border border-[#F5A2BC]/60 hover:border-[#E83E75] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center justify-center"
          >
            Inquire
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Book ${service.title} on WhatsApp`}
            className="min-h-[42px] sm:min-h-[38px] px-3.5 py-2 sm:py-1.5 text-xs text-white noor-cta-primary rounded-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Book Now</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>
      </div>
    </motion.article>
  );
}

export function ServicesSection({ onOpenBooking }: ServicesSectionProps) {
  const { services, settings } = useSalon();
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('MAKEUP');
  const [searchTerm, setSearchTerm] = useState('');

  const whatsappBase = settings.whatsappLink || settings.whatsappNumber;

  const countsByCategory = useMemo(() => {
    const map: Record<ServiceCategory, number> = {
      MAKEUP: 0,
      HAIR: 0,
      SKINCARE: 0,
      GROOMING: 0,
      NAILS: 0,
      OTHER: 0,
    };
    for (const s of services) {
      if (map[s.category] !== undefined) map[s.category] += 1;
    }
    return map;
  }, [services]);

  const filteredServices = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return services.filter((s) => {
      const matchesCat =
        q.length > 0 ? true : selectedCategory === 'ALL' || s.category === selectedCategory;
      const matchesSearch =
        q.length === 0 ||
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [services, selectedCategory, searchTerm]);

  const activeMeta = useMemo(() => {
    if (selectedCategory === 'ALL' || searchTerm.trim().length > 0) return null;
    return SERVICE_CATEGORIES.find((c) => c.key === selectedCategory) ?? null;
  }, [selectedCategory, searchTerm]);

  return (
    <section
      id="services"
      className="relative py-16 sm:py-24 lg:py-32 bg-[#FFF7F4] border-t border-[#E9BFA2]/45 overflow-x-clip"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 right-0 h-[440px] w-[440px] rounded-full blur-[150px] opacity-45"
        style={{
          background: 'radial-gradient(circle, #FCE1E8 0%, #F5A2BC 42%, transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-8">
        {/* Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-8 mb-8 sm:mb-12">
          <div className="max-w-2xl">
            <p className="font-subheading text-xs font-bold tracking-[0.2em] uppercase text-[#E83E75] mb-2.5 sm:mb-3.5">
              01. Curated Salon Menu
            </p>
            <h2 className="heading-extrabold text-[clamp(2rem,8.5vw,3.75rem)] leading-[1.04] text-[#391725]">
              Complete Luxury{' '}
              <span className="noor-gradient-text">Services</span>
            </h2>
          </div>

          <p className="max-w-md text-sm sm:text-[15px] leading-[1.68] sm:leading-[1.72] text-[#5C3847]">
            Every service is customized to your skin tone, occasion, and comfort.
            Pricing is maintained live by our studio — select any treatment to book
            directly on WhatsApp.
          </p>
        </div>

        {/* Category Filter Tabs + Search */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 sm:gap-4 pb-6 sm:pb-8 mb-7 sm:mb-10 border-b border-[#E9BFA2]/55">
          <div
            role="tablist"
            aria-label="Service categories"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto snap-x snap-proximity pb-1 xl:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            {SERVICE_CATEGORIES.map((cat) => {
              const active = searchTerm.trim() === '' && selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCategory(cat.key);
                  }}
                  className={`min-h-[42px] px-4 py-2 font-subheading text-xs sm:text-[13px] font-bold rounded-md transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 border ${
                    active
                      ? 'noor-cta-primary text-white border-transparent'
                      : 'bg-white/85 text-[#391725] border-[#F5A2BC]/55 hover:border-[#E83E75] hover:bg-white shadow-sm'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      active ? 'text-white/90' : 'text-[#825A6A]'
                    }`}
                  >
                    {countsByCategory[cat.key]}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              role="tab"
              aria-selected={searchTerm.trim() === '' && selectedCategory === 'ALL'}
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('ALL');
              }}
              className={`min-h-[42px] px-4 py-2 font-subheading text-xs sm:text-[13px] font-bold rounded-md transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 border ${
                searchTerm.trim() === '' && selectedCategory === 'ALL'
                  ? 'noor-cta-primary text-white border-transparent'
                  : 'bg-white/85 text-[#391725] border-[#F5A2BC]/55 hover:border-[#F16B55] hover:bg-white shadow-sm'
              }`}
            >
              <span>All</span>
              <span
                className={`tabular-nums text-[11px] ${
                  searchTerm.trim() === '' && selectedCategory === 'ALL'
                    ? 'text-white/90'
                    : 'text-[#825A6A]'
                }`}
              >
                {services.length}
              </span>
            </button>
          </div>

          {/* Search box with squircle icon */}
          <div className="relative w-full xl:w-76 shrink-0">
            <span
              aria-hidden="true"
              className="noor-icon-squircle pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center text-[#E83E75]"
            >
              <Search className="h-3.5 w-3.5" />
            </span>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search services..."
              aria-label="Search salon services"
              className="w-full min-h-[44px] bg-white/90 border border-[#F5A2BC]/60 rounded-md pl-11 pr-10 py-2 text-sm text-[#391725] placeholder:text-[#9C7685] focus:border-[#E83E75] focus:outline-none transition-colors shadow-sm"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="noor-icon-squircle absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center text-[#5C3847] hover:text-[#E83E75] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Editorial Showcase Split */}
        {activeMeta && (
          <motion.div
            key={activeMeta.key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 items-stretch mb-10 noor-glass rounded-xl overflow-hidden"
          >
            <div className="lg:col-span-5">
              <CategoryArtPanel meta={activeMeta} />
            </div>
            <div className="lg:col-span-7 p-5 sm:p-10 lg:p-12 flex flex-col justify-between gap-5 sm:gap-6">
              <div>
                <p className="font-subheading text-xs font-bold tracking-[0.18em] uppercase text-[#E83E75] mb-2.5 sm:mb-3">
                  Category {activeMeta.index} · {countsByCategory[activeMeta.key]} Treatments
                </p>
                <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#391725] leading-[1.1] mb-3 sm:mb-4">
                  {activeMeta.headline}
                </h3>
                <p className="text-sm sm:text-[15px] leading-[1.68] sm:leading-[1.72] text-[#5C3847] max-w-xl">
                  {activeMeta.summary}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href={buildServiceWhatsAppUrl(`${activeMeta.label} Consultation`, whatsappBase)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 font-subheading text-xs sm:text-[13px] font-bold text-[#391725] hover:text-[#E83E75] transition-colors group"
                >
                  <span className="noor-icon-squircle-accent h-9 w-9 inline-flex items-center justify-center text-white shrink-0">
                    <MessageCircle className="h-4 w-4" />
                  </span>
                  <span className="border-b border-[#E83E75]/50 pb-0.5 group-hover:border-[#E83E75]">
                    Ask about {activeMeta.label} availability on WhatsApp
                  </span>
                </a>
              </div>
            </div>
          </motion.div>
        )}

        {/* Services Grid */}
        {filteredServices.length === 0 ? (
          <div className="noor-glass rounded-xl p-12 text-center">
            <p className="font-display text-2xl font-bold text-[#391725] mb-2">
              No matching services found
            </p>
            <p className="text-sm text-[#5C3847] mb-6">
              Try searching for Bridal Makeup, Hydra Facial, Hair Styling, or Mehndi.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('ALL');
              }}
              className="noor-cta-secondary px-5 py-2.5 text-xs uppercase tracking-[0.08em] rounded-md cursor-pointer"
            >
              Show All Services
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <AnimatePresence mode="popLayout">
              {filteredServices.map((service, idx) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  indexNumber={idx + 1}
                  whatsappBase={whatsappBase}
                  onInquire={(name) => onOpenBooking(name)}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}
