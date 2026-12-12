import { createMemo, createSignal, Show, storage, Text, View } from 'lupine.native.core';
import { Card, col, EmptyView, Fab, formatDate, Header, IconButton, MessageBox, router, SectionList, SegmentedControl, Statistic, Swipeable, t, theme, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { amountOf, dateKey, FinanceItem, FinanceMeta, money, parseDate, todayKey } from '../../data/models';
import { finances, sync } from '../../data/store';
import { MenuButton } from '../../shell/menu';
import { SyncBar } from '../../shell/sync-bar';

/** the height of a row */
const ROW = 72;

export type Period = 'month' | 'year' | 'all';
const savedPeriod = storage.get('finance.period');
const [period, setPeriodSignal] = createSignal<Period>(savedPeriod === 'year' || savedPeriod === 'all' ? savedPeriod : 'month');
/** what the list and its totals show; kept on the device */
export const setPeriod = (p: Period) => {
  setPeriodSignal(p);
  storage.set('finance.period', p === 'month' ? null : p);
};
const inPeriod = (date: string) => {
  const p = period();
  return p === 'all' || date.startsWith(todayKey().slice(0, p === 'month' ? 7 : 4));
};

const newRecord = () => router.push('/finance-edit');

export const confirmDelete = async (f: FinanceMeta) => {
  if (!(await MessageBox.confirm({ title: f.title || undefined, message: t('finance.confirmDelete', 'Delete this record?'), okText: t('ln.delete', 'Delete'), destructive: true }))) return false;
  finances.remove(f.id);
  Toast.info(t('finance.deleted', 'Record deleted'));
  return true;
};

/** the rows that have something */
export const filled = (items: FinanceItem[] = []) => items.filter((i) => i.amount.trim() || i.remark.trim());

/** Today, Yesterday, or the date with its day of the week */
export const dayName = (date: string) => {
  const d = parseDate(date);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date === todayKey()) return t('finance.today', 'Today');
  if (date === dateKey(yesterday)) return t('finance.yesterday', 'Yesterday');
  return `${formatDate(d)} ${t('finance.weekdays', 'Sun,Mon,Tue,Wed,Thu,Fri,Sat').split(',')[d.getDay()]}`;
};

/** the first remark of the rows, and how many rows there are */
const summary = (items: FinanceItem[]) => {
  const rows = filled(items);
  const remark = rows.find((i) => i.remark.trim())?.remark.trim();
  const count = rows.length === 1 ? t('finance.oneItem', '1 item') : t('finance.items', '{n} items', { n: rows.length });
  return remark ? (rows.length > 1 ? `${remark} · ${count}` : remark) : count;
};

/** A record: tap it to read it, push it to the left to edit or delete it. */
const FinanceRow = (p: { f: FinanceMeta }) => {
  const { f } = p;
  return (
    <View style={{ height: ROW, paddingHorizontal: 12, paddingBottom: 8 }}>
      <View style={{ flex: 1, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: () => theme().c[theme().mode === 'dark' ? 'bgElevated' : 'separator'] }}>
        <Swipeable
          testID={`finance-${f.id}`} onPress={() => router.push(`/finance/${f.id}`)}
          right={[
            { label: tr('finance.edit', 'Edit'), icon: icons.pencil, color: '#1677ff', onPress: () => router.push('/finance-edit', { id: f.id }), testID: `finance-edit-${f.id}` },
            { label: tr('ln.delete', 'Delete'), icon: icons.trash, color: '#e5383b', onPress: () => void confirmDelete(f), testID: `finance-delete-${f.id}` },
          ]}
        >
          <View style={{ height: ROW - 10, flexDirection: 'row', backgroundColor: col('bgElevated') }}>
            <View style={{ width: 6, backgroundColor: f.color || 'transparent' }} />
            <View style={{ flex: 1, paddingLeft: 12, justifyContent: 'center', gap: 3 }}>
              <Text numberOfLines={1} testID={`finance-title-${f.id}`} style={{ fontSize: 16, fontWeight: '600', color: col('text') }}>{f.title || t('finance.untitled', 'Untitled')}</Text>
              <Text numberOfLines={1} style={{ fontSize: 13, color: col('textSecondary') }}>{() => summary(f.items)}</Text>
            </View>
            <View style={{ paddingLeft: 8, paddingRight: 14, alignItems: 'flex-end', justifyContent: 'center', gap: 3 }}>
              <Text numberOfLines={1} testID={`finance-amount-${f.id}`} style={{ fontSize: 16, fontWeight: '600', color: col('text') }}>{money(amountOf(f.items))}</Text>
              <Text style={{ fontSize: 12, color: col('textTertiary') }}>{f.time}</Text>
            </View>
          </View>
        </Swipeable>
      </View>
    </View>
  );
};

interface Day {
  date: string;
  items: FinanceMeta[];
  total: number;
}

/** The second tab: the finance records of a month, a year or all, by day. */
export const Finance = () => {
  // the list is sorted newest first: the records of a day are together
  const days = createMemo(() => {
    const out: Day[] = [];
    for (const f of finances.list()) {
      if (!inPeriod(f.date)) continue;
      let day = out[out.length - 1];
      if (!day || day.date !== f.date) out.push((day = { date: f.date, items: [], total: 0 }));
      day.items.push(f);
      day.total += amountOf(f.items);
    }
    return out;
  });
  const total = () => days().reduce((sum, d) => sum + d.total, 0);
  const count = () => days().reduce((sum, d) => sum + d.items.length, 0);
  const header = (
    <View style={{ paddingHorizontal: 12, paddingTop: 12, paddingBottom: 4, gap: 12 }}>
      <SegmentedControl
        options={[
          { value: 'month', label: tr('finance.month', 'This month') },
          { value: 'year', label: tr('finance.year', 'This year') },
          { value: 'all', label: tr('finance.all', 'All') },
        ]}
        value={period} onChange={setPeriod} testID='finance-period'
      />
      <Card style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 2 }}>
          <Statistic title={tr('finance.total', 'Total')} value={total} decimals={2} testID='finance-total' />
        </View>
        <View style={{ flex: 1 }}>
          <Statistic title={tr('finance.records', 'Records')} value={count} testID='finance-count' />
        </View>
      </Card>
    </View>
  );
  return (
    <View testID='page-finance' style={{ flex: 1, backgroundColor: col('bgSecondary') }}>
      <Header
        title={tr('nav.finance', 'Finance')} left={<MenuButton />}
        right={<IconButton name={icons.search} color={col('headerText')} onPress={() => router.push('/finance-search')} testID='finance-search' />}
      />
      <SyncBar />
      <Show
        when={() => finances.list().length > 0}
        fallback={
          <Show when={() => sync.status() === 'ready'}>
            <View testID='finance-empty' style={{ flex: 1, justifyContent: 'center' }}>
              <EmptyView icon={icons.pencil} title={tr('finance.empty', 'No records yet')} action={tr('finance.new', 'New record')} onAction={newRecord} />
            </View>
          </Show>
        }
      >
        <View style={{ flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
          <SectionList<FinanceMeta, Day>
            sections={days} header={header} estimatedHeight={ROW} style={{ flex: 1 }} testID='finance-list'
            empty={
              <View testID='finance-period-empty'>
                <EmptyView icon={icons.calendar} title={tr('finance.periodEmpty', 'No records in this period')} action={tr('finance.new', 'New record')} onAction={newRecord} />
              </View>
            }
            // space: the last one can be scrolled above the button
            footer={<View style={{ height: 96 }} />}
            title={(day) => (
              <View testID={`finance-day-${day.date}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 6, backgroundColor: col('bgSecondary') }}>
                <Text numberOfLines={1} style={{ flex: 1, fontSize: 13, fontWeight: '600', color: col('textSecondary') }}>{() => dayName(day.date)}</Text>
                <Text testID={`finance-day-total-${day.date}`} style={{ fontSize: 13, fontWeight: '600', color: col('textSecondary') }}>{money(day.total)}</Text>
              </View>
            )}
          >
            {(f) => <FinanceRow f={f} />}
          </SectionList>
        </View>
      </Show>
      <Fab icon={icons.plus} onPress={newRecord} testID='finance-add' />
    </View>
  );
};
