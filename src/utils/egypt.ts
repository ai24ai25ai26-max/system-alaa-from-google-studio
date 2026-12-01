export const EGYPTIAN_GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الدقهلية',
  'الشرقية',
  'المنوفية',
  'الغربية',
  'البحيرة',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'مطروح',
  'الوادي الجديد',
  'شمال سيناء',
  'جنوب سيناء',
] as const;

export function normalizeEgyptPhone(raw: string): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.startsWith('20') && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  return digits.slice(0, 11);
}

export function sanitizePhoneInput(raw: string, isInternational: boolean): string {
  const value = String(raw ?? '');
  if (isInternational) {
    const hasPlus = value.trim().startsWith('+');
    const digits = value.replace(/\D/g, '').slice(0, 18);
    return hasPlus ? `+${digits}` : digits;
  }
  return value.replace(/\D/g, '').slice(0, 11);
}

export function isValidEgyptPhone(raw: string): boolean {
  const normalized = normalizeEgyptPhone(raw);
  return /^01[0125][0-9]{8}$/.test(normalized);
}

export function isValidPhone(raw: string, isInternational: boolean): boolean {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return true;
  if (isInternational) {
    return trimmed.replace(/\D/g, '').length >= 7;
  }
  return isValidEgyptPhone(trimmed);
}

export function buildWhatsAppHref(rawPhone: string, prefilledMessage?: string): string | null {
  const raw = String(rawPhone ?? '').trim();
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7) return null;

  let waDigits = digits;
  if (digits.length === 11 && digits.startsWith('01')) {
    waDigits = `2${digits}`; // 010xxxxxxxx -> 2010xxxxxxxx
  } else if (digits.startsWith('00')) {
    waDigits = digits.slice(2);
  }

  const base = `https://wa.me/${waDigits}`;
  if (prefilledMessage && prefilledMessage.trim()) {
    return `${base}?text=${encodeURIComponent(prefilledMessage)}`;
  }
  return base;
}
