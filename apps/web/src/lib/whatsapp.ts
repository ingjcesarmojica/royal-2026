// WhatsApp Click-to-Chat (wa.me).
// Permite que cada vendedor escriba desde su propio WhatsApp, sin API de Meta ni tokens.
const DEFAULT_COUNTRY_CODE = '57';

/**
 * Construye el enlace de WhatsApp con el mensaje prellenado.
 * Si el teléfono tiene 10 dígitos le antepone el código de país (57 por defecto).
 * Devuelve null si el cliente no tiene teléfono válido.
 */
export function buildWhatsAppUrl(
  phone: string,
  message?: string,
  countryCode: string = DEFAULT_COUNTRY_CODE,
): string | null {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;

  let full = digits;
  if (countryCode && digits.length === 10) full = `${countryCode}${digits}`;

  const base = `https://wa.me/${full}`;
  const text = String(message || '').trim();
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Abre WhatsApp (Web o app) con el mensaje prellenado. Devuelve false si no hay teléfono. */
export function openWhatsApp(phone: string, message?: string, countryCode?: string): boolean {
  const url = buildWhatsAppUrl(phone, message, countryCode);
  if (!url) return false;
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}