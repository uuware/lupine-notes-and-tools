// What the app keeps: notes, diary entries, finance records and tools. The fields are those of the first version of the
// app (its files in GitHub, Dropbox or Google Drive and its backups are read as they are).

export type Category = 'notes' | 'diaries' | 'finances' | 'tools';
export const CATEGORIES: Category[] = ['notes', 'diaries', 'finances', 'tools'];

export interface Note {
  id: number;
  title: string;
  /** plain text; notes of the first version have HTML (see isHtml) */
  content: string;
  updatedAt: number;
  /** pictures as data: urls (the first version) */
  images?: string[];
  /** '' or '#e53935' */
  color?: string;
  /** larger first */
  orderIndex?: number;
}
/** a note in the list (list.json): without its text and pictures */
export type NoteMeta = Omit<Note, 'content' | 'images'> & { preview?: string };

export interface Diary {
  id: number;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  content: string;
  color?: string;
  updatedAt: number;
  /** larger first */
  orderIndex?: number;
}
export type DiaryMeta = Omit<Diary, 'content'> & { preview?: string };

export interface FinanceItem {
  /** as typed: '12.5', '-3' */
  amount: string;
  remark: string;
}
export interface Finance {
  id: number;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm */
  time: string;
  color: string;
  items: FinanceItem[];
  remark: string;
  updatedAt: number;
  /** smaller first */
  orderIndex?: number;
}
export type FinanceMeta = Omit<Finance, 'remark'>;

export type ToolType = 'days_matter' | 'habit' | 'todo' | 'focus';
export type DaysMatterCycle = 'one-off' | 'monthly' | 'yearly';
export type FocusAnimation = 'hourglass' | 'candle' | 'incense';
export interface ToolItem {
  id: string;
  /** smaller first */
  sortIndex: number;
  type: ToolType;
  title: string;
  color?: string;
  daysMatter?: { cycle: DaysMatterCycle; targetDate: string };
  habit?: { checkInDates: string[] };
  todo?: { description: string; isCompleted: boolean };
  focus?: { durationMinutes: number; animationTheme: FocusAnimation; remainingSeconds?: number };
}

/** the colors a note, an entry or a tool can be marked with */
export const COLORS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#546e7a'];

// ---- dates: YYYY-MM-DD in the time zone of the device

const two = (n: number) => String(n).padStart(2, '0');
export const dateKey = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const todayKey = () => dateKey(new Date());
export const timeKey = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
/** YYYY-MM-DD (and HH:mm) to a Date; an invalid one: today */
export const parseDate = (date: string, time = '') => {
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return y && m && d ? new Date(y, m - 1, d, h || 0, min || 0) : new Date();
};

// ---- text

/** the notes of the first version were written with an HTML editor */
export const isHtml = (text: string) => /<\/?(p|div|br|span|b|i|u|ul|ol|li|h[1-6]|strong|em|img|a)\b[^>]*>/i.test(text);
/** HTML as plain text: blocks and <br> are new lines */
export const htmlToText = (html: string) =>
  html
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6])\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
/** the first line or so of a text, for lists */
export const preview = (text: string) => (isHtml(text) ? htmlToText(text) : text).replace(/\s+/g, ' ').trim().slice(0, 120);

// ---- finance

export const amountOf = (items: FinanceItem[] = []) => items.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);
export const money = (v: number) => v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// ---- tools

/** days in a row with a check-in, up to today (or yesterday, when today has none yet) */
export const habitStreak = (dates: string[] = []) => {
  const set = new Set(dates);
  const d = new Date();
  if (!set.has(dateKey(d))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (set.has(dateKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
};

/** the next day of a date that matters: the date itself (one-off), or its next day of the month or of the year */
export const nextTargetDate = (target: string, cycle: DaysMatterCycle = 'one-off'): Date => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // YYYY-MM-DD; the first version kept MM-DD for yearly ones and D for monthly ones
  const parts = target.split('-').map(Number);
  const d = parts[parts.length - 1];
  const m = parts.length >= 2 ? parts[parts.length - 2] : 1;
  const y = parts.length >= 3 ? parts[0] : today.getFullYear();
  if (cycle === 'yearly')
    for (let i = 0; i < 100; i++) {
      const t = new Date(today.getFullYear() + i, m - 1, d);
      if (t.getDate() === d && t >= today) return t;
    }
  if (cycle === 'monthly')
    for (let i = 0; i < 120; i++) {
      const t = new Date(today.getFullYear(), today.getMonth() + i, d);
      if (t.getDate() === d && t >= today) return t;
    }
  return new Date(y, m - 1, d);
};
/** days from today to the next day of a date that matters; negative: that many days ago */
export const daysToTarget = (target: string, cycle?: DaysMatterCycle) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((nextTargetDate(target, cycle).getTime() - today) / 86400000);
};
