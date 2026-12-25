export const USERNAME_PATTERN = /^[a-z0-9_.]+$/;
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const ALLOWED_UPLOAD_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'application/pdf',
  'text/plain',
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
]);
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const COUNTRY_CODES = [
  { code: '+91', label: 'India', iso: 'IN' },
  { code: '+1', label: 'United States', iso: 'US' },
  { code: '+44', label: 'United Kingdom', iso: 'GB' },
  { code: '+61', label: 'Australia', iso: 'AU' },
  { code: '+65', label: 'Singapore', iso: 'SG' },
  { code: '+971', label: 'UAE', iso: 'AE' },
  { code: '+49', label: 'Germany', iso: 'DE' },
  { code: '+81', label: 'Japan', iso: 'JP' },
] as const;

export function formatPhoneE164(countryCode: string, rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  const cleanCode = countryCode.startsWith('+') ? countryCode : `+${countryCode.replace(/\D/g, '')}`;
  return `${cleanCode}${digits}`;
}

export function validatePhoneNumber(countryCode: string, rawNumber: string): { valid: boolean; error?: string; e164: string } {
  const digits = rawNumber.replace(/\D/g, '');
  const e164 = formatPhoneE164(countryCode, digits);
  if (digits.length < 7 || digits.length > 15) {
    return { valid: false, error: 'Enter a valid mobile number (7–15 digits).', e164 };
  }
  if (countryCode === '+91' && digits.length !== 10) {
    return { valid: false, error: 'Indian mobile numbers must be exactly 10 digits.', e164 };
  }
  return { valid: true, e164 };
}

export function validateUsername(username: string): { valid: boolean; error?: string; normalized: string } {
  const normalized = username.trim().toLowerCase();
  if (normalized.length < 3 || normalized.length > 32) {
    return { valid: false, error: 'Username must be 3–32 characters.', normalized };
  }
  if (!USERNAME_PATTERN.test(normalized)) {
    return { valid: false, error: 'Use only lowercase letters, numbers, underscores, or dots.', normalized };
  }
  return { valid: true, normalized };
}

export function validateDisplayName(name: string): { valid: boolean; error?: string; trimmed: string } {
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { valid: false, error: 'Enter your full name (at least 2 characters).', trimmed };
  }
  if (trimmed.length > 80) {
    return { valid: false, error: 'Name must be 80 characters or fewer.', trimmed };
  }
  return { valid: true, trimmed };
}

export function validateUploadFile(file: { type: string; size: number; name: string }): { valid: boolean; error?: string } {
  if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
    return { valid: false, error: 'Unsupported file type. Upload JPG, PNG, WebP, GIF, MP4, WebM, PDF, TXT, or audio.' };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { valid: false, error: 'File exceeds the 10 MB safety limit.' };
  }
  return { valid: true };
}

export function isSafeMediaUrl(url: string | undefined): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/') || url.startsWith('blob:') || url.startsWith('data:image/') || url.startsWith('data:audio/')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatTimeShort(iso: string | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatRelativeDay(iso: string | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'now';
  if (diffMins < 60) return `${diffMins}m`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24 && d.getDate() === now.getDate()) {
    return formatTimeShort(iso);
  }
  if (diffHours < 48) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isStatusExpired(expiresAtIso: string, nowMs = Date.now()): boolean {
  const t = new Date(expiresAtIso).getTime();
  if (Number.isNaN(t)) return true;
  return t <= nowMs;
}

export function computeCooldownRemaining(targetEpochMs: number, nowMs = Date.now()): number {
  if (targetEpochMs <= nowMs) return 0;
  return Math.ceil((targetEpochMs - nowMs) / 1000);
}

export function extractMentions(text: string): string[] {
  const matches = text.match(/@([a-zA-Z0-9_.]{2,32})/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
}

export function generateInviteCode(length = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * chars.length);
    result += chars[idx];
  }
  return result;
}

export function makeSafeId(prefix = 'id'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'id';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
