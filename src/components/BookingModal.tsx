import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, MessageCircle, Send, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useSalon } from '../context/SalonContext';
import { submitAppointmentInquiry } from '../lib/salonService';
import {
  buildFullBookingWhatsAppUrl,
  buildServiceWhatsAppUrl,
} from '../lib/whatsapp';
import { FIELD_LIMITS } from '../types';

interface BookingModalProps {
  open: boolean;
  initialService?: string;
  onClose: () => void;
}

export function BookingModal({ open, initialService, onClose }: BookingModalProps) {
  const { services, settings, user, userProfile } = useSalon();
  const whatsappBase = settings.whatsappLink || settings.whatsappNumber;

  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceName, setServiceName] = useState(initialService || 'Bridal Makeup');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successUrl, setSuccessUrl] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setServiceName(initialService || services[0]?.title || 'Bridal Makeup');
      setClientName((prev) =>
        prev.trim() ? prev : userProfile?.fullName?.trim() || user?.displayName?.trim() || '',
      );
      setPhone((prev) => (prev.trim() ? prev : userProfile?.phone?.trim() || ''));
      setError(null);
      setSuccessUrl(null);
    }
  }, [open, initialService, services, userProfile?.fullName, userProfile?.phone, user?.displayName]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (clientName.trim().length < FIELD_LIMITS.inquiry.clientNameMin) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (
      phone.trim().length < FIELD_LIMITS.inquiry.phoneMin ||
      !FIELD_LIMITS.inquiry.phonePattern.test(phone.trim())
    ) {
      setError('Please enter a valid WhatsApp or phone number.');
      return;
    }

    setSubmitting(true);
    try {
      await submitAppointmentInquiry({
        clientName,
        phone,
        serviceName,
        preferredDate,
        preferredTime,
        notes,
        source: 'whatsapp',
      });
      setSuccessUrl(
        buildFullBookingWhatsAppUrl(
          { clientName, phone, serviceName, preferredDate, preferredTime, notes },
          whatsappBase,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save request right now. Use instant WhatsApp below.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[85] bg-[#391725]/32 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Book an appointment"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl max-h-[92dvh] flex flex-col bg-[#FFF7F4] rounded-t-3xl sm:rounded-2xl border border-[#F5A2BC]/75 sm:my-auto shadow-[0_36px_80px_-24px_rgba(57,23,37,0.3)] overflow-hidden"
          >
            <div className="h-[2px] w-full noor-gradient-line shrink-0" aria-hidden="true" />
            <div
              aria-hidden="true"
              className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#E9BFA2]/85 shrink-0"
            />

            <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3.5 sm:px-9 sm:pt-8 sm:pb-5 border-b border-[#F5A2BC]/30 sm:border-b-0 shrink-0">
              <div>
                <p className="font-subheading text-[11px] sm:text-xs font-bold tracking-[0.18em] uppercase text-[#E83E75] mb-1">
                  Noor Makeover Studio
                </p>
                <h2 className="font-display text-xl sm:text-3xl font-bold text-[#391725]">
                  Book Your Appointment
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close booking dialog"
                className="noor-icon-squircle h-11 w-11 sm:h-10 sm:w-10 text-[#391725] hover:text-[#E83E75] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-9 sm:pt-0 sm:pb-9">

            {successUrl ? (
              <div className="py-4">
                <span className="noor-icon-squircle-accent h-13 w-13 inline-flex items-center justify-center text-white mb-5">
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <h3 className="font-display text-2xl font-bold text-[#391725] mb-2">
                  Request Received
                </h3>
                <p className="text-sm text-[#5C3847] leading-[1.72] mb-7">
                  We have logged your booking inquiry for{' '}
                  <span className="font-subheading font-bold text-[#391725]">
                    {serviceName}
                  </span>
                  . Send your pre-filled WhatsApp message now to confirm availability
                  directly with our team.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={successUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="noor-cta-primary min-h-[46px] px-6 py-3 text-xs tracking-[0.08em] uppercase text-white rounded-md inline-flex items-center gap-2"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Open WhatsApp Chat</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={onClose}
                    className="noor-cta-secondary min-h-[46px] px-5 py-3 text-xs rounded-md cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="modal-service"
                    className="block font-subheading text-xs font-bold text-[#391725] mb-1.5"
                  >
                    Selected Service *
                  </label>
                  <select
                    id="modal-service"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    className="w-full min-h-[42px] bg-white border border-[#F5A2BC]/65 rounded-md px-3 py-2 text-sm text-[#391725] focus:border-[#E83E75] focus:outline-none"
                  >
                    {!services.some((s) => s.title === serviceName) && (
                      <option value={serviceName}>{serviceName}</option>
                    )}
                    {services.map((s) => (
                      <option key={s.id} value={s.title}>
                        {s.title}
                        {s.priceLabel ? ` — ${s.priceLabel}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="modal-name"
                      className="block font-subheading text-xs font-bold text-[#391725] mb-1.5"
                    >
                      Full Name *
                    </label>
                    <input
                      id="modal-name"
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.inquiry.clientNameMax}
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Your name"
                      className="w-full min-h-[42px] bg-white border border-[#F5A2BC]/65 rounded-md px-3 py-2 text-sm text-[#391725] placeholder:text-[#9F7B8A] focus:border-[#E83E75] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="modal-phone"
                      className="block font-subheading text-xs font-bold text-[#391725] mb-1.5"
                    >
                      WhatsApp / Phone *
                    </label>
                    <input
                      id="modal-phone"
                      type="tel"
                      required
                      maxLength={FIELD_LIMITS.inquiry.phoneMax}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 3XX XXXXXXX"
                      className="w-full min-h-[42px] bg-white border border-[#F5A2BC]/65 rounded-md px-3 py-2 text-sm text-[#391725] placeholder:text-[#9F7B8A] focus:border-[#E83E75] focus:outline-none tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="modal-date"
                      className="block font-subheading text-xs font-bold text-[#391725] mb-1.5"
                    >
                      Preferred Date
                    </label>
                    <input
                      id="modal-date"
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full min-h-[42px] bg-white border border-[#F5A2BC]/65 rounded-md px-3 py-2 text-sm text-[#391725] focus:border-[#E83E75] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="modal-time"
                      className="block font-subheading text-xs font-bold text-[#391725] mb-1.5"
                    >
                      Preferred Slot
                    </label>
                    <select
                      id="modal-time"
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                      className="w-full min-h-[42px] bg-white border border-[#F5A2BC]/65 rounded-md px-3 py-2 text-sm text-[#391725] focus:border-[#E83E75] focus:outline-none"
                    >
                      <option value="">Flexible</option>
                      <option value="Morning (11 AM – 1 PM)">Morning (11 AM – 1 PM)</option>
                      <option value="Afternoon (1 PM – 4 PM)">Afternoon (1 PM – 4 PM)</option>
                      <option value="Evening (4 PM – 8 PM)">Evening (4 PM – 8 PM)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="modal-notes"
                    className="block font-subheading text-xs font-bold text-[#391725] mb-1.5"
                  >
                    Notes (Optional)
                  </label>
                  <textarea
                    id="modal-notes"
                    rows={2}
                    maxLength={FIELD_LIMITS.inquiry.notesMax}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Event details, outfit colors, or preferences..."
                    className="w-full bg-white border border-[#F5A2BC]/65 rounded-md px-3 py-2 text-sm text-[#391725] placeholder:text-[#9F7B8A] focus:border-[#E83E75] focus:outline-none resize-none"
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-xs text-[#9E1C46] border border-[#E83E75]/45 bg-[#FCE1E8] rounded-md px-3 py-2"
                  >
                    {error}
                  </p>
                )}

                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 min-h-[46px] noor-cta-primary px-5 py-3 text-xs tracking-[0.08em] uppercase text-white rounded-md inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{submitting ? 'Saving...' : 'Submit Inquiry'}</span>
                  </button>
                  <a
                    href={buildServiceWhatsAppUrl(serviceName, whatsappBase)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="noor-cta-secondary min-h-[46px] px-5 py-3 text-xs rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <MessageCircle className="h-4 w-4 text-[#E83E75]" />
                    <span>Instant WhatsApp</span>
                  </a>
                </div>
              </form>
            )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
