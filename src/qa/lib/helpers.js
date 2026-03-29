import { format, formatDistanceToNowStrict } from 'date-fns';
import { enUS, hi, ru } from 'date-fns/locale';

import { LEVELS } from '@/qa/lib/constants';

const localeMap = {
  en: enUS,
  ru,
  hi,
};

export function generateId(prefix) {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`;
  }

  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function getLevelFromXp(xp = 0) {
  return LEVELS.find((level) => xp >= level.minXp && xp < level.maxXp) ?? LEVELS[0];
}

export function getXpProgress(xp = 0) {
  const currentLevel = getLevelFromXp(xp);
  const currentIndex = LEVELS.findIndex((level) => level.id === currentLevel.id);
  const nextLevel = LEVELS[currentIndex + 1];

  if (!nextLevel) {
    return {
      currentLevel,
      nextLevel: null,
      progress: 100,
      remaining: 0,
    };
  }

  const range = nextLevel.minXp - currentLevel.minXp;
  const progress = Math.min(100, Math.round(((xp - currentLevel.minXp) / range) * 100));

  return {
    currentLevel,
    nextLevel,
    progress,
    remaining: Math.max(0, nextLevel.minXp - xp),
  };
}

export function formatNumber(value, language = 'en') {
  return new Intl.NumberFormat(language).format(value ?? 0);
}

export function formatDate(value, language = 'en') {
  if (!value) {
    return '';
  }

  return format(new Date(value), 'MMM d, yyyy', { locale: localeMap[language] ?? enUS });
}

export function formatDateTime(value, language = 'en') {
  if (!value) {
    return '';
  }

  return format(new Date(value), 'MMM d, yyyy, HH:mm', { locale: localeMap[language] ?? enUS });
}

export function formatRelativeTime(value, language = 'en') {
  if (!value) {
    return '';
  }

  return formatDistanceToNowStrict(new Date(value), {
    addSuffix: true,
    locale: localeMap[language] ?? enUS,
  });
}

export function getLocalizedText(value, language = 'en') {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  return value[language] ?? value.en ?? Object.values(value)[0] ?? '';
}

export function getBrowserDefaults() {
  const locale = navigator.language || 'en-US';
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const preferredLanguage = locale.startsWith('ru') ? 'ru' : locale.startsWith('hi') ? 'hi' : 'en';
  const country = detectCountryFromLocale(locale);

  return {
    locale,
    timezone,
    preferredLanguage,
    country,
  };
}

export function detectCountryFromLocale(locale) {
  try {
    const intlLocale = new Intl.Locale(locale);

    if (!intlLocale.region) {
      return 'Other';
    }

    const displayNames = new Intl.DisplayNames([locale], { type: 'region' });
    return displayNames.of(intlLocale.region) ?? 'Other';
  } catch {
    return 'Other';
  }
}

export function buildAvatarGradient(seed = '') {
  const gradients = [
    'from-pink-500 via-orange-400 to-yellow-300',
    'from-sky-500 via-cyan-400 to-emerald-400',
    'from-fuchsia-500 via-violet-500 to-blue-500',
    'from-emerald-400 via-lime-400 to-yellow-300',
  ];

  const index = seed.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) % gradients.length;
  return gradients[index];
}

export function formatLocaleLanguage(language) {
  if (language === 'ru') {
    return 'Русский';
  }

  if (language === 'hi') {
    return 'हिन्दी';
  }

  return 'English';
}

export function getLanguageFlag(language) {
  if (language === 'ru') {
    return '🇷🇺';
  }

  if (language === 'hi') {
    return '🇮🇳';
  }

  return '🇺🇸';
}

export function getStatusTone(status) {
  const toneMap = {
    critical: 'bg-rose-500/15 text-rose-200 border-rose-400/30',
    high: 'bg-orange-500/15 text-orange-200 border-orange-400/30',
    medium: 'bg-sky-500/15 text-sky-200 border-sky-400/30',
    low: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
    blocker: 'bg-rose-500/20 text-rose-100 border-rose-300/40',
    major: 'bg-orange-500/15 text-orange-200 border-orange-400/30',
    minor: 'bg-sky-500/15 text-sky-200 border-sky-400/30',
    cosmetic: 'bg-violet-500/15 text-violet-200 border-violet-400/30',
    suggestion: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
    new: 'bg-sky-500/15 text-sky-200 border-sky-400/30',
    triaged: 'bg-orange-500/15 text-orange-200 border-orange-400/30',
    in_progress: 'bg-fuchsia-500/15 text-fuchsia-200 border-fuchsia-400/30',
    fixed: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
    verified: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/30',
    closed: 'bg-slate-500/20 text-slate-200 border-slate-400/30',
    duplicate: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
    cannot_reproduce: 'bg-slate-500/20 text-slate-200 border-slate-400/30',
    rejected: 'bg-rose-500/15 text-rose-200 border-rose-400/30',
    accepted: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
    reviewed: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/30',
    submitted: 'bg-fuchsia-500/15 text-fuchsia-200 border-fuchsia-400/30',
    not_started: 'bg-slate-500/20 text-slate-200 border-slate-400/30',
    pass: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
    fail: 'bg-rose-500/15 text-rose-200 border-rose-400/30',
    blocked: 'bg-orange-500/15 text-orange-200 border-orange-400/30',
    skipped: 'bg-slate-500/20 text-slate-200 border-slate-400/30',
  };

  return toneMap[status] ?? 'bg-white/10 text-white border-white/10';
}
