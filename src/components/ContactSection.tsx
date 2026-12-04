import { ArrowUpRight, Clock, Globe, MapPin, MessageCircle } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { buildGeneralWhatsAppUrl } from '../lib/whatsapp';

interface ContactSectionProps {
  onOpenBooking: (serviceName?: string) => void;
  onOpenAdmin: () => void;
}

function isSafeGoogleMapsEmbed(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://www.google.com/maps/embed') ||
    trimmed.startsWith('https://maps.google.com/maps')
  );
}

export function ContactSection({ onOpenBooking, onOpenAdmin }: ContactSectionProps) {
  const { settings, isAdmin } = useSalon();
  const whatsappUrl = buildGeneralWhatsAppUrl(
    settings.whatsappLink || settings.whatsappNumber,
  );
  const hasAddress = Boolean(settings.address.trim() || settings.city.trim());
  const fullAddress = [settings.address.trim(), settings.city.trim()]
    .filter(Boolean)
    .join(', ');
  const hasHours = Boolean(settings.businessHours.trim());
  const hasEmbed = isSafeGoogleMapsEmbed(settings.googleMapsEmbedUrl);
  const hasMapsLink = settings.googleMapsLink.trim().startsWith('https://');
  const hasInstagram = settings.instagramUrl.trim().startsWith('https://');
  const hasFacebook = settings.facebookUrl.trim().startsWith('https://');

  return (
    <section
      id="contact"
      className="relative py-16 sm:py-24 lg:py-32 bg-[#FCE1E8] border-t border-[#F5A2BC]/50 overflow-hidden"
    >
      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-8 mb-9 sm:mb-14">
          <div className="max-w-2xl">
            <p className="font-subheading text-xs font-bold tracking-[0.2em] uppercase text-[#E83E75] mb-2.5 sm:mb-3.5">
              07. Visit &amp; Connect
            </p>
            <h2 className="heading-extrabold text-[clamp(2rem,8.5vw,3.75rem)] leading-[1.04] text-[#391725]">
              Get in{' '}
              <span className="noor-gradient-text">Touch</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onOpenBooking()}
            className="noor-cta-primary w-full sm:w-auto sm:self-start lg:self-auto min-h-[46px] px-6 py-3 text-xs tracking-[0.09em] uppercase text-white rounded-md inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Book Appointment</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
          {/* Contact Details Column with Squircle Glass-Shine Icon Tiles */}
          <div className="lg:col-span-5 grid grid-cols-1 gap-3.5 sm:gap-4">
            {/* Official WhatsApp */}
            <div className="noor-glass rounded-xl p-4.5 sm:p-6 flex items-start gap-3.5 sm:gap-4">
              <span className="noor-icon-squircle-accent h-11 w-11 sm:h-12 sm:w-12 inline-flex items-center justify-center text-white shrink-0">
                <MessageCircle className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-subheading text-[11px] font-bold tracking-[0.14em] uppercase text-[#E83E75] mb-1">
                  Official WhatsApp
                </p>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-display text-xl sm:text-[26px] font-bold text-[#391725] hover:text-[#E83E75] transition-colors tabular-nums block break-words"
                >
                  {settings.whatsappNumber}
                </a>
                <p className="text-xs text-[#5C3847] mt-1">
                  Fastest way to confirm bridal dates, consultations, and availability.
                </p>
              </div>
            </div>

            {/* Editable Business Hours */}
            <div className="noor-glass rounded-xl p-6 flex items-start gap-4">
              <span className="noor-icon-squircle h-12 w-12 inline-flex items-center justify-center text-[#F16B55] shrink-0">
                <Clock className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-subheading text-[11px] font-bold tracking-[0.14em] uppercase text-[#F16B55] mb-1.5">
                  Business Hours
                </p>
                {hasHours ? (
                  <p className="text-sm leading-[1.7] text-[#391725] whitespace-pre-line">
                    {settings.businessHours}
                  </p>
                ) : (
                  <p className="text-sm leading-[1.68] text-[#6E4757]">
                    Business hours are editable in the Admin Studio. Message us on
                    WhatsApp for current daily timings.
                  </p>
                )}
              </div>
            </div>

            {/* Editable Salon Address */}
            <div className="noor-glass rounded-xl p-6 flex items-start gap-4">
              <span className="noor-icon-squircle h-12 w-12 inline-flex items-center justify-center text-[#E83E75] shrink-0">
                <MapPin className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-subheading text-[11px] font-bold tracking-[0.14em] uppercase text-[#E83E75] mb-1.5">
                  Salon Address
                </p>
                {hasAddress ? (
                  <p className="text-sm leading-[1.68] text-[#391725]">{fullAddress}</p>
                ) : (
                  <p className="text-sm leading-[1.68] text-[#6E4757]">
                    Address placeholder — add the verified studio location via the Admin
                    Studio, or request directions via WhatsApp.
                  </p>
                )}
                {hasMapsLink && (
                  <a
                    href={settings.googleMapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1.5 font-subheading text-xs font-bold text-[#E83E75] hover:text-[#391725] transition-colors"
                  >
                    <span>Open in Google Maps</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Editable Social Media Links */}
            <div className="noor-glass rounded-xl p-6 flex items-center justify-between gap-4">
              <div className="flex items-start gap-4 min-w-0">
                <span className="noor-icon-squircle h-12 w-12 inline-flex items-center justify-center text-[#391725] shrink-0">
                  <Globe className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-subheading text-[11px] font-bold tracking-[0.14em] uppercase text-[#825A6A] mb-1">
                    Social Channels
                  </p>
                  {!hasInstagram && !hasFacebook ? (
                    <p className="text-xs text-[#6E4757]">
                      Add official Instagram &amp; Facebook links in Admin Studio.
                    </p>
                  ) : (
                    <div className="flex items-center gap-4 mt-1 font-subheading text-sm font-bold">
                      {hasInstagram && (
                        <a
                          href={settings.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#391725] hover:text-[#E83E75] transition-colors inline-flex items-center gap-1"
                        >
                          <span>Instagram</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {hasFacebook && (
                        <a
                          href={settings.facebookUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#391725] hover:text-[#F16B55] transition-colors inline-flex items-center gap-1"
                        >
                          <span>Facebook</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="font-subheading text-xs font-bold text-[#E83E75] hover:text-[#391725] underline underline-offset-4 cursor-pointer shrink-0"
                >
                  Edit
                </button>
              )}
            </div>
          </div>

          {/* Bright Light Luxury Google Maps Frame / Architectural Placeholder */}
          <div className="lg:col-span-7 bg-white p-2 sm:p-2.5 rounded-xl border border-[#F5A2BC]/60 shadow-[0_24px_56px_-26px_rgba(57,23,37,0.2)] min-h-[300px] sm:min-h-[390px] flex flex-col">
            {hasEmbed ? (
              <iframe
                title={`${settings.brandName} location on Google Maps`}
                src={settings.googleMapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full min-h-[290px] sm:min-h-[380px] border-0 rounded-lg"
              />
            ) : (
              <div className="relative flex-1 rounded-lg flex flex-col items-center justify-center p-6 sm:p-12 text-center bg-[#FFF7F4] overflow-hidden border border-[#E9BFA2]/45">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 800 500"
                  fill="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  preserveAspectRatio="xMidYMid slice"
                >
                  <defs>
                    <pattern id="noorMapGridLight" width="46" height="46" patternUnits="userSpaceOnUse">
                      <path
                        d="M 46 0 L 0 0 0 46"
                        fill="none"
                        stroke="rgba(233,191,162,0.42)"
                        strokeWidth="0.8"
                      />
                    </pattern>
                    <radialGradient id="noorMapGlowLight" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#F5A2BC" stopOpacity="0.45" />
                      <stop offset="52%" stopColor="#FCE1E8" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#FFF7F4" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <rect width="800" height="500" fill="url(#noorMapGridLight)" />
                  <circle cx="400" cy="250" r="240" fill="url(#noorMapGlowLight)" />
                  <circle cx="400" cy="250" r="88" stroke="#E83E75" strokeOpacity="0.32" strokeDasharray="4 6" />
                  <circle cx="400" cy="250" r="154" stroke="#E9BFA2" strokeOpacity="0.6" />
                </svg>

                <div className="relative z-10 max-w-md">
                  <div className="noor-icon-squircle-accent mx-auto mb-5 h-14 w-14 flex items-center justify-center text-white">
                    <MapPin className="h-6 w-6" />
                  </div>
                  <p className="font-subheading text-xs font-bold tracking-[0.18em] uppercase text-[#E83E75] mb-2">
                    Google Maps Ready
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#391725] mb-3">
                    {hasAddress ? fullAddress : 'Studio Map Location'}
                  </h3>
                  <p className="text-sm leading-[1.72] text-[#5C3847] mb-6">
                    {hasAddress
                      ? 'Add a Google Maps embed URL in the Admin Studio to show an interactive street map here.'
                      : 'No address has been published yet. Paste your verified salon address and Google Maps embed URL inside the Admin Studio to activate live map directions.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {hasMapsLink ? (
                      <a
                        href={settings.googleMapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="noor-cta-primary min-h-[42px] px-5 py-2.5 text-xs tracking-[0.08em] uppercase text-white rounded-md inline-flex items-center gap-2"
                      >
                        <span>Open Google Maps</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="noor-cta-primary min-h-[42px] px-5 py-2.5 text-xs tracking-[0.08em] uppercase text-white rounded-md inline-flex items-center gap-2"
                      >
                        <span>Request Location on WhatsApp</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={onOpenAdmin}
                        className="noor-cta-secondary min-h-[42px] px-5 py-2.5 text-xs rounded-md cursor-pointer"
                      >
                        Configure in Admin
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
