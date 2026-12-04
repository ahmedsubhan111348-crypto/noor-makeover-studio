import { MessageCircle } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { buildGeneralWhatsAppUrl } from '../lib/whatsapp';

export function FloatingWhatsApp() {
  const { settings } = useSalon();
  const whatsappUrl = buildGeneralWhatsAppUrl(
    settings.whatsappLink || settings.whatsappNumber,
  );

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat on WhatsApp with ${settings.brandName}`}
      className="group fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40 h-13 w-13 sm:h-14 sm:w-14 flex items-center justify-center"
    >
      <span className="noor-icon-squircle-accent h-full w-full flex items-center justify-center text-white">
        <MessageCircle className="h-6 w-6" />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute right-17 px-3.5 py-2 font-subheading text-xs font-bold text-[#391725] bg-white/95 backdrop-blur-md border border-[#F5A2BC]/65 rounded-md shadow-[0_12px_28px_-14px_rgba(57,23,37,0.22)] whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200"
      >
        Book on WhatsApp · {settings.whatsappNumber}
      </span>
    </a>
  );
}
