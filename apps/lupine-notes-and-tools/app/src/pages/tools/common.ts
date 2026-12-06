// what the tools pages share: the kinds, the texts of days and times, deleting
import { createSignal } from 'lupine.native.core';
import { formatDate, MessageBox, t, Toast } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { DaysMatterCycle, daysToTarget, FocusAnimation, nextTargetDate, parseDate, ToolItem, ToolType } from '../../data/models';
import { tools } from '../../data/store';

export const KINDS: ToolType[] = ['days_matter', 'habit', 'todo', 'focus'];
export const isKind = (v?: string): v is ToolType => KINDS.includes(v as ToolType);

/** the name, icon and color of a kind */
export const kindName = (k: ToolType) =>
  ({ days_matter: t('tools.kind.daysMatter', 'Days that matter'), habit: t('tools.kind.habit', 'Habit'), todo: t('tools.kind.todo', 'To-do'), focus: t('tools.kind.focus', 'Focus timer') })[k];
export const kindIcon = (k: ToolType) => ({ days_matter: icons.calendar, habit: icons.check, todo: icons.list, focus: icons.clock })[k];
export const kindColor = (k: ToolType) => ({ days_matter: '#e5383b', habit: '#43a047', todo: '#1677ff', focus: '#8e24aa' })[k];

export const cycleName = (c: DaysMatterCycle = 'one-off') => ({ 'one-off': t('tools.cycle.oneOff', 'One-off'), monthly: t('tools.cycle.monthly', 'Monthly'), yearly: t('tools.cycle.yearly', 'Yearly') })[c];
export const animationName = (a: FocusAnimation = 'hourglass') => ({ hourglass: t('tools.anim.hourglass', 'Hourglass'), candle: t('tools.anim.candle', 'Candle'), incense: t('tools.anim.incense', 'Incense') })[a];

// ---- days that matter

const two = (n: number | string) => String(n).padStart(2, '0');
/** the target as YYYY-MM-DD: the first version keeps MM-DD for yearly days and D for monthly ones */
export const fullTarget = (target = '') => {
  const p = target.split('-');
  if (p.length >= 3) return target;
  return `${new Date().getFullYear()}-${two(p.length === 2 ? p[0] : 1)}-${two(p[p.length - 1] || 1)}`;
};
/** a date as kept for a cycle: YYYY-MM-DD (one-off), MM-DD (yearly), D (monthly) */
export const keptTarget = (d: Date, cycle: DaysMatterCycle) =>
  cycle === 'yearly' ? `${two(d.getMonth() + 1)}-${two(d.getDate())}` : cycle === 'monthly' ? String(d.getDate()) : `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const targetDate = (target?: string) => parseDate(fullTarget(target));
/** Dec 25 */
export const monthDay = (d: Date) => {
  const month = t('ln.months', 'January,February,March,April,May,June,July,August,September,October,November,December').split(',')[d.getMonth()];
  return t('tools.monthDay', '{month} {d}', { month: /^[A-Z]/.test(month) ? month.slice(0, 3) : month, d: d.getDate() });
};

export const daysOf = (item: ToolItem) => daysToTarget(fullTarget(item.daysMatter?.targetDate), item.daysMatter?.cycle);
export const nextOf = (item: ToolItem) => nextTargetDate(fullTarget(item.daysMatter?.targetDate), item.daysMatter?.cycle);
/** in 3 days, today, 2 days ago */
export const daysText = (n: number) =>
  n === 0 ? t('tools.today', 'Today') : n > 0 ? (n === 1 ? t('tools.inDay', 'in 1 day') : t('tools.inDays', 'in {n} days', { n })) : n === -1 ? t('tools.dayAgo', '1 day ago') : t('tools.daysAgo', '{n} days ago', { n: -n });
/** the date and the cycle: Dec 25, 2026 · Yearly */
export const daysWhen = (item: ToolItem) => `${formatDate(nextOf(item))} · ${cycleName(item.daysMatter?.cycle)}`;

// ---- habit

export const toggleDate = (item: ToolItem, day: string) => {
  const dates = item.habit?.checkInDates || [];
  return tools.save({ id: item.id, habit: { checkInDates: dates.includes(day) ? dates.filter((d) => d !== day) : [...dates, day].sort() } });
};

// ---- focus

/** 25:00, 1:05:00 */
export const clockText = (seconds: number) => {
  const s = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(s / 3600);
  return `${h ? `${h}:${two(Math.floor(s / 60) % 60)}` : two(Math.floor(s / 60))}:${two(s % 60)}`;
};
/** the timer to start when its page opens (the start button of the list) */
export const [startOnOpen, setStartOnOpen] = createSignal('');

// ---- deleting

export const confirmDelete = async (item: ToolItem) => {
  if (!(await MessageBox.confirm({ title: item.title, message: t('tools.confirmDelete', 'Delete this tool?'), okText: t('ln.delete', 'Delete'), destructive: true }))) return false;
  tools.remove(item.id);
  Toast.info(t('tools.deleted', 'Tool deleted'));
  return true;
};
