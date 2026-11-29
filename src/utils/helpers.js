import { AVATAR_COLORS } from './constants.js';

/** Join class names, skipping falsy values. */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

/** Short unique id with a readable prefix. */
export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function pickAvatarColor(seed = '') {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function percent(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

/** Progress of a project = completed tasks / total tasks (falls back to status). */
export function projectProgress(project, tasks) {
  const related = tasks.filter((t) => t.projectId === project.id);
  if (!related.length) return project.status === 'Completed' ? 100 : 0;
  return percent(related.filter((t) => t.status === 'Completed').length, related.length);
}

export function includesText(haystack, needle) {
  return String(haystack || '').toLowerCase().includes(String(needle || '').toLowerCase().trim());
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Password rule: 8+ chars, upper, lower, number. */
export const PASSWORD_RULES = {
  required: 'Password is required',
  minLength: { value: 8, message: 'Password must be at least 8 characters' },
  validate: {
    upper: (v) => /[A-Z]/.test(v) || 'Include at least one uppercase letter',
    lower: (v) => /[a-z]/.test(v) || 'Include at least one lowercase letter',
    number: (v) => /\d/.test(v) || 'Include at least one number',
  },
};
