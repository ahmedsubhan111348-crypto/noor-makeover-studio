import { OFFICIAL_WHATSAPP_URL } from '../data/seedData';

export function buildWhatsAppBaseUrl(whatsappNumberOrLink?: string): string {
  if (!whatsappNumberOrLink) return OFFICIAL_WHATSAPP_URL;
  const trimmed = whatsappNumberOrLink.trim();
  if (trimmed.startsWith('https://wa.me/')) {
    return trimmed.split('?')[0];
  }
  const digits = trimmed.replace(/[^0-9]/g, '');
  if (digits.length >= 8) {
    return `https://wa.me/${digits}`;
  }
  return OFFICIAL_WHATSAPP_URL;
}

export function buildServiceWhatsAppMessage(serviceName: string): string {
  return `Hello Noor Makeover Studio! I want to book an appointment.\n\nMy Selected Service: ${serviceName}\n\nPlease share availability and appointment details.`;
}

export function buildServiceWhatsAppUrl(
  serviceName: string,
  whatsappBase?: string,
): string {
  const base = buildWhatsAppBaseUrl(whatsappBase);
  const message = buildServiceWhatsAppMessage(serviceName);
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildGeneralWhatsAppUrl(whatsappBase?: string): string {
  const base = buildWhatsAppBaseUrl(whatsappBase);
  const message =
    'Hello Noor Makeover Studio! I want to book an appointment.\n\nPlease share your available time slots and appointment details.';
  return `${base}?text=${encodeURIComponent(message)}`;
}

export interface FullBookingDetails {
  clientName: string;
  phone: string;
  serviceName: string;
  preferredDate?: string;
  preferredTime?: string;
  notes?: string;
}

export function buildFullBookingWhatsAppUrl(
  details: FullBookingDetails,
  whatsappBase?: string,
): string {
  const base = buildWhatsAppBaseUrl(whatsappBase);
  const lines = [
    'Hello Noor Makeover Studio! I want to book an appointment.',
    '',
    `Name: ${details.clientName.trim()}`,
    `Phone: ${details.phone.trim()}`,
    `My Selected Service: ${details.serviceName.trim()}`,
  ];
  if (details.preferredDate?.trim()) {
    lines.push(`Preferred Date: ${details.preferredDate.trim()}`);
  }
  if (details.preferredTime?.trim()) {
    lines.push(`Preferred Time: ${details.preferredTime.trim()}`);
  }
  if (details.notes?.trim()) {
    lines.push(`Notes: ${details.notes.trim()}`);
  }
  lines.push('', 'Please share availability and appointment details.');
  return `${base}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildAdminReplyWhatsAppUrl(
  clientPhone: string,
  clientName: string,
  serviceName: string,
): string {
  let digits = clientPhone.replace(/[^0-9]/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    digits = `92${digits.slice(1)}`;
  }
  const message = `Hello ${clientName}! Thank you for contacting Noor Makeover Studio regarding ${serviceName}. We would love to assist you with availability and booking details.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
