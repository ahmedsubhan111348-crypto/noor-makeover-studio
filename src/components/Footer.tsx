import { ArrowUpRight, Lock, MessageCircle, RotateCcw } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { buildGeneralWhatsAppUrl } from '../lib/whatsapp';

interface FooterProps {
  onOpenAdmin: () => void;
  onReplayIntro: () => void;
  onOpenCookieSettings: () => void;
}

export function Footer({ onOpenAdmin, onReplayIntro, onOpenCookieSettings }: FooterProps) {
  const { settings, isAdmin } = useSalon();
  const whatsappUrl = buildGeneralWhatsAppUrl(
    settings.whatsappLink || settings.whatsappNumber,
  );
  const year = new Date().getFullYear();

  const hasInstagram = settings.instagramUrl.trim().startsWith('https://');
  const hasFacebook = settings.facebookUrl.trim().startsWith('https://');

  return (
    <footer className="bg-[#FFF7F4] border-t border-[#E9BFA2]/65 pt-12 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:py-16">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#E9BFA2]/55">
          <div className="md:col-span-5">
            <p className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.015em] text-[#391725] mb-3">
              {settings.brandName || 'Noor Makeover Studio'}
            </p>
            <p className="text-sm text-[#5C3847] max-w-sm leading-[1.72] mb-5">
              {settings.tagline || 'Where Beauty Becomes an Art.'} Luxury beauty artistry,
              bridal makeovers, hair couture, and serene skincare crafted for women in
              Pakistan.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 font-subheading text-sm font-bold text-[#391725] hover:text-[#E83E75] transition-colors tabular-nums"
            >
              <span className="noor-icon-squircle-accent h-8 w-8 inline-flex items-center justify-center text-white shrink-0">
                <MessageCircle className="h-4 w-4" />
              </span>
              <span>WhatsApp: {settings.whatsappNumber}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#E83E75]" />
            </a>
          </div>

          <div className="md:col-span-4">
            <p className="font-subheading text-xs font-bold tracking-[0.16em] uppercase text-[#E83E75] mb-4">
              Explore
            </p>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-[#5C3847]">
              <li>
                <a href="#services" className="hover:text-[#391725] transition-colors">
                  Services
                </a>
              </li>
              <li>
                <a href="#gallery" className="hover:text-[#391725] transition-colors">
                  Gallery
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-[#391725] transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="#testimonials" className="hover:text-[#391725] transition-colors">
                  Reviews
                </a>
              </li>
              <li>
                <a href="#booking" className="hover:text-[#391725] transition-colors">
                  Booking
                </a>
              </li>
              <li>
                <a href="#contact" className="hover:text-[#391725] transition-colors">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 flex flex-col justify-between gap-4">
            <div>
              <p className="font-subheading text-xs font-bold tracking-[0.16em] uppercase text-[#E83E75] mb-4">
                Studio Access
              </p>
              <div className="flex flex-col items-start gap-3 text-sm">
                {hasInstagram && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-subheading font-bold text-[#391725] hover:text-[#E83E75] transition-colors inline-flex items-center gap-1"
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
                    className="font-subheading font-bold text-[#391725] hover:text-[#F16B55] transition-colors inline-flex items-center gap-1"
                  >
                    <span>Facebook</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="inline-flex items-center gap-2.5 font-subheading text-xs font-bold text-[#391725] hover:text-[#E83E75] transition-colors cursor-pointer"
                  >
                    <span className="noor-icon-squircle h-8 w-8 inline-flex items-center justify-center text-[#E83E75]">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                    <span>Admin Studio</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="inline-flex items-center gap-2.5 font-subheading text-xs font-semibold text-[#825A6A] hover:text-[#391725] transition-colors cursor-pointer"
                >
                  <span className="noor-icon-squircle h-7 w-7 inline-flex items-center justify-center text-[#F16B55]">
                    <RotateCcw className="h-3 w-3" />
                  </span>
                  <span>Replay Opening</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#825A6A]">
          <p>
            © {year} {settings.brandName || 'Noor Makeover Studio'}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-subheading font-semibold">
            <button
              type="button"
              onClick={onOpenCookieSettings}
              className="min-h-[36px] inline-flex items-center text-[#825A6A] hover:text-[#E83E75] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              Cookie Settings
            </button>
            <span aria-hidden="true">·</span>
            <span>
              {settings.city.trim() ? `${settings.city.trim()}, Pakistan` : 'Pakistan'} · By
              Appointment
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
