import { motion } from 'motion/react';
import { ArrowUpRight, CalendarHeart, CheckCircle2, MessageCircle, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useSalon } from '../context/SalonContext';
import { submitAppointmentInquiry } from '../lib/salonService';
import {
  buildFullBookingWhatsAppUrl,
  buildServiceWhatsAppMessage,
  buildServiceWhatsAppUrl,
} from '../lib/whatsapp';
import { FIELD_LIMITS } from '../types';

export function WhatsAppBookingSection() {
  const { services, settings, user, userProfile } = useSalon();
  const whatsappBase = settings.whatsappLink || settings.whatsappNumber;

  const [quickService, setQuickService] = useState('Bridal Makeup');

  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceName, setServiceName] = useState('Bridal Makeup');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedWhatsAppUrl, setSubmittedWhatsAppUrl] = useState<string | null>(null);

  useEffect(() => {
    const defaultName = userProfile?.fullName?.trim() || user?.displayName?.trim() || '';
    const defaultPhone = userProfile?.phone?.trim() || '';
    if (defaultName) {
      setClientName((prev) => (prev.trim() ? prev : defaultName));
    }
    if (defaultPhone) {
      setPhone((prev) => (prev.trim() ? prev : defaultPhone));
    }
  }, [userProfile?.fullName, userProfile?.phone, user?.displayName]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (clientName.trim().length < FIELD_LIMITS.inquiry.clientNameMin) {
      setFormError('Please enter your full name.');
      return;
    }
    if (
      phone.trim().length < FIELD_LIMITS.inquiry.phoneMin ||
      !FIELD_LIMITS.inquiry.phonePattern.test(phone.trim())
    ) {
      setFormError('Please enter a valid WhatsApp or phone number (e.g. +92 323 9740512).');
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
        source: 'website',
      });
      const url = buildFullBookingWhatsAppUrl(
        { clientName, phone, serviceName, preferredDate, preferredTime, notes },
        whatsappBase,
      );
      setSubmittedWhatsAppUrl(url);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not save your inquiry right now. Please tap Chat on WhatsApp directly.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setClientName(userProfile?.fullName?.trim() || user?.displayName?.trim() || '');
    setPhone(userProfile?.phone?.trim() || '');
    setPreferredDate('');
    setPreferredTime('');
    setNotes('');
    setSubmittedWhatsAppUrl(null);
    setFormError(null);
  };

  return (
    <section
      id="booking"
      className="relative py-16 sm:py-24 lg:py-32 bg-[#FFF7F4] border-t border-[#E9BFA2]/50 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[520px] w-[720px] rounded-full blur-[150px] opacity-50"
        style={{
          background:
            'radial-gradient(circle, rgba(252,225,232,0.95) 0%, rgba(233,191,162,0.45) 55%, transparent 78%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="max-w-2xl mb-9 sm:mb-14">
          <p className="font-subheading text-xs font-bold tracking-[0.2em] uppercase text-[#E83E75] mb-2.5 sm:mb-3.5">
            06. Reservations &amp; Concierge
          </p>
          <h2 className="heading-extrabold text-[clamp(2rem,8.5vw,3.75rem)] leading-[1.04] text-[#391725]">
            Book on{' '}
            <span className="noor-gradient-text">WhatsApp</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
          {/* Left Panel: Instant WhatsApp Message Builder */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5 noor-glass-soft rounded-xl p-5 sm:p-10 flex flex-col justify-between gap-6 sm:gap-8"
          >
            <div>
              <div className="flex items-center gap-3.5 mb-5">
                <span className="noor-icon-squircle-accent h-11 w-11 inline-flex items-center justify-center text-white shrink-0">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <p className="font-subheading text-xs font-bold tracking-[0.16em] uppercase text-[#E83E75]">
                  Instant Concierge
                </p>
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#391725] leading-tight mb-3.5">
                Prefer a direct message?
              </h3>
              <p className="text-sm leading-[1.72] text-[#5C3847] mb-7">
                Pick a service below to generate your ready-to-send booking message for
                our official WhatsApp desk at{' '}
                <span className="font-subheading font-bold text-[#391725] tabular-nums">
                  {settings.whatsappNumber}
                </span>
                .
              </p>

              <label
                className="block font-subheading text-xs font-bold text-[#391725] mb-2"
                htmlFor="quick-wa-service"
              >
                Choose a Service
              </label>
              <select
                id="quick-wa-service"
                value={quickService}
                onChange={(e) => setQuickService(e.target.value)}
                className="w-full min-h-[44px] bg-white border border-[#F5A2BC]/70 rounded-md px-3.5 py-2.5 text-sm text-[#391725] focus:border-[#E83E75] focus:outline-none mb-6 shadow-sm"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.title}>
                    {s.title}
                  </option>
                ))}
              </select>

              <div className="p-4 bg-white/90 border border-[#E9BFA2]/70 rounded-lg">
                <p className="font-subheading text-[11px] font-bold tracking-[0.14em] uppercase text-[#825A6A] mb-2">
                  Generated WhatsApp Message
                </p>
                <p className="text-xs leading-[1.72] text-[#391725] whitespace-pre-line">
                  {buildServiceWhatsAppMessage(quickService)}
                </p>
              </div>
            </div>

            <a
              href={buildServiceWhatsAppUrl(quickService, whatsappBase)}
              target="_blank"
              rel="noopener noreferrer"
              className="noor-cta-primary w-full min-h-[50px] px-4 sm:px-6 py-3.5 text-xs sm:text-[13px] tracking-[0.06em] sm:tracking-[0.08em] uppercase text-white rounded-md inline-flex items-center justify-center gap-2 min-w-0"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span className="truncate">Book {quickService} on WhatsApp</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </a>
          </motion.div>

          {/* Right Panel: Validated Appointment Inquiry Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="lg:col-span-7 noor-glass rounded-xl p-5 sm:p-10 flex flex-col justify-between"
          >
            {submittedWhatsAppUrl ? (
              <div className="flex flex-col items-start justify-center h-full py-6">
                <span className="noor-icon-squircle-accent h-14 w-14 inline-flex items-center justify-center text-white mb-6">
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <p className="font-subheading text-xs font-bold tracking-[0.18em] uppercase text-[#E83E75] mb-2">
                  Inquiry Recorded
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-bold text-[#391725] mb-4">
                  Thank you, {clientName}.
                </h3>
                <p className="text-sm sm:text-[15px] leading-[1.72] text-[#5C3847] max-w-lg mb-8">
                  Your appointment request for{' '}
                  <span className="font-subheading font-bold text-[#391725]">
                    {serviceName}
                  </span>{' '}
                  has been saved for our studio team. Tap below to send the complete
                  summary on WhatsApp for the fastest confirmation.
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href={submittedWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="noor-cta-primary min-h-[48px] px-6 py-3 text-xs tracking-[0.09em] uppercase text-white rounded-md inline-flex items-center gap-2"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Confirm via WhatsApp</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="noor-cta-secondary min-h-[48px] px-5 py-3 text-xs rounded-md cursor-pointer"
                  >
                    Submit Another Request
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col h-full justify-between gap-6"
              >
                <div>
                  <div className="flex items-center gap-3.5 mb-5">
                    <span className="noor-icon-squircle h-11 w-11 inline-flex items-center justify-center text-[#E83E75] shrink-0">
                      <CalendarHeart className="h-5 w-5" />
                    </span>
                    <p className="font-subheading text-xs font-bold tracking-[0.16em] uppercase text-[#F16B55]">
                      Appointment Request
                    </p>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#391725] mb-6">
                    Request Your Preferred Date
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="inq-name"
                        className="block font-subheading text-xs font-bold text-[#391725] mb-2"
                      >
                        Full Name *
                      </label>
                      <input
                        id="inq-name"
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.inquiry.clientNameMax}
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full min-h-[44px] bg-white border border-[#F5A2BC]/65 rounded-md px-3.5 py-2.5 text-sm text-[#391725] placeholder:text-[#9F7B8A] focus:border-[#E83E75] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="inq-phone"
                        className="block font-subheading text-xs font-bold text-[#391725] mb-2"
                      >
                        WhatsApp / Phone Number *
                      </label>
                      <input
                        id="inq-phone"
                        type="tel"
                        required
                        maxLength={FIELD_LIMITS.inquiry.phoneMax}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+92 3XX XXXXXXX"
                        className="w-full min-h-[44px] bg-white border border-[#F5A2BC]/65 rounded-md px-3.5 py-2.5 text-sm text-[#391725] placeholder:text-[#9F7B8A] focus:border-[#E83E75] focus:outline-none tabular-nums"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="inq-service"
                        className="block font-subheading text-xs font-bold text-[#391725] mb-2"
                      >
                        Selected Service *
                      </label>
                      <select
                        id="inq-service"
                        value={serviceName}
                        onChange={(e) => setServiceName(e.target.value)}
                        className="w-full min-h-[44px] bg-white border border-[#F5A2BC]/65 rounded-md px-3.5 py-2.5 text-sm text-[#391725] focus:border-[#E83E75] focus:outline-none"
                      >
                        {services.map((s) => (
                          <option key={s.id} value={s.title}>
                            {s.title}
                            {s.priceLabel ? ` — ${s.priceLabel}` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="inq-date"
                        className="block font-subheading text-xs font-bold text-[#391725] mb-2"
                      >
                        Preferred Date
                      </label>
                      <input
                        id="inq-date"
                        type="date"
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full min-h-[44px] bg-white border border-[#F5A2BC]/65 rounded-md px-3.5 py-2.5 text-sm text-[#391725] focus:border-[#E83E75] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="inq-time"
                        className="block font-subheading text-xs font-bold text-[#391725] mb-2"
                      >
                        Preferred Time
                      </label>
                      <select
                        id="inq-time"
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="w-full min-h-[44px] bg-white border border-[#F5A2BC]/65 rounded-md px-3.5 py-2.5 text-sm text-[#391725] focus:border-[#E83E75] focus:outline-none"
                      >
                        <option value="">Flexible / Any slot</option>
                        <option value="Morning (11 AM – 1 PM)">Morning (11 AM – 1 PM)</option>
                        <option value="Afternoon (1 PM – 4 PM)">Afternoon (1 PM – 4 PM)</option>
                        <option value="Evening (4 PM – 8 PM)">Evening (4 PM – 8 PM)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="inq-notes"
                        className="block font-subheading text-xs font-bold text-[#391725] mb-2"
                      >
                        Event or Styling Notes (Optional)
                      </label>
                      <textarea
                        id="inq-notes"
                        rows={3}
                        maxLength={FIELD_LIMITS.inquiry.notesMax}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Share your event type, outfit colors, or any skin sensitivities..."
                        className="w-full bg-white border border-[#F5A2BC]/65 rounded-md px-3.5 py-2.5 text-sm text-[#391725] placeholder:text-[#9F7B8A] focus:border-[#E83E75] focus:outline-none resize-none"
                      />
                    </div>
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="mt-4 text-xs text-[#9E1C46] border border-[#E83E75]/45 bg-[#FCE1E8] rounded-md px-3.5 py-2.5"
                    >
                      {formError}
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                  <p className="text-xs text-[#825A6A]">
                    Your inquiry is stored privately for studio coordinators only.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="noor-cta-primary w-full sm:w-auto min-h-[48px] px-7 py-3 text-xs tracking-[0.09em] uppercase text-white rounded-md inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Send className="h-3.5 w-3.5 shrink-0" />
                    <span>{submitting ? 'Submitting...' : 'Submit Inquiry'}</span>
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
