import { createMemo, createSignal, For, ScrollView, Show, Text, View, windowInfo } from 'lupine.native.core';
import { Calendar, col, EmptyView, Fab, formatDate, Header, IconButton, MessageBox, router, SegmentedControl, Swipeable, t, theme, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { dateKey, DiaryMeta, parseDate, todayKey } from '../../data/models';
import { diaries, sync } from '../../data/store';
import { MenuButton } from '../../shell/menu';
import { SyncBar } from '../../shell/sync-bar';

type Filter = 'month' | 'year' | 'all';

/** a day as text with its weekday: Dec 6, 2026 · Sunday */
export const dayText = (key: string) => {
  const d = parseDate(key);
  const weekday = t('diary.weekdays', 'Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday').split(',')[d.getDay()];
  return `${formatDate(d)} · ${weekday}`;
};

/** the entry of a day (the first one, if there are more) */
export const entryOf = (key: string) => diaries.list().find((d) => d.date === key);

export const confirmDelete = async (entry: DiaryMeta) => {
  const ok = await MessageBox.confirm({ title: entry.title || dayText(entry.date), message: t('diary.confirmDelete', 'Delete this diary entry?'), okText: t('ln.delete', 'Delete'), destructive: true });
  if (!ok) return false;
  diaries.remove(entry.id);
  Toast.info(t('diary.deleted', 'Entry deleted'));
  return true;
};

/** a day: its entry if there is one, else a new entry for it */
const openDay = (d: Date) => {
  const key = dateKey(d);
  const entry = entryOf(key);
  if (entry) router.push(`/diary/${entry.id}`);
  else router.push('/diary-edit', { date: key });
};
const writeToday = () => router.push('/diary-edit', { date: todayKey() });

/** An entry: tap it to read it, push it to the left to edit or delete it. */
const DiaryRow = (p: { entry: DiaryMeta }) => {
  const { entry } = p;
  return (
    <View style={{ borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: () => theme().c[theme().mode === 'dark' ? 'bgElevated' : 'separator'] }}>
      <Swipeable
        testID={`diary-${entry.id}`} onPress={() => router.push(`/diary/${entry.id}`)}
        right={[
          { label: tr('diary.edit', 'Edit'), icon: icons.pencil, color: '#1677ff', onPress: () => router.push('/diary-edit', { id: entry.id }), testID: `diary-row-edit-${entry.id}` },
          { label: tr('ln.delete', 'Delete'), icon: icons.trash, color: '#e5383b', onPress: () => void confirmDelete(entry), testID: `diary-row-delete-${entry.id}` },
        ]}
      >
        <View style={{ minHeight: 84, flexDirection: 'row', backgroundColor: col('bgElevated') }}>
          <View style={{ width: 6, backgroundColor: entry.color || 'transparent' }} />
          <View style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 10, justifyContent: 'center', gap: 3 }}>
            <Text testID={`diary-date-${entry.id}`} style={{ fontSize: 12, fontWeight: '600', color: col('primary') }}>{() => dayText(entry.date)}</Text>
            <Text numberOfLines={1} testID={`diary-title-${entry.id}`} style={{ fontSize: 16, fontWeight: '600', color: col('text') }}>{entry.title || t('diary.untitled', 'Untitled')}</Text>
            {entry.preview && <Text numberOfLines={1} style={{ fontSize: 14, color: col('textSecondary') }}>{entry.preview}</Text>}
          </View>
        </View>
      </Swipeable>
    </View>
  );
};

/** The raised middle tab: a month with the days that have an entry marked, and the entries below it. */
export const Diary = () => {
  const now = new Date();
  // the day pressed last (the calendar opens on its month)
  const [selected, setSelected] = createSignal(now);
  // the month the calendar shows
  const [shown, setShown] = createSignal({ y: now.getFullYear(), m: now.getMonth() });
  const [filter, setFilter] = createSignal<Filter>('month');
  const dates = createMemo(() => new Set(diaries.list().map((d) => d.date)));
  const press = (d: Date) => {
    setSelected(d);
    openDay(d);
  };
  const visible = createMemo(() => {
    const { y, m } = shown();
    const prefix = filter() === 'month' ? `${y}-${String(m + 1).padStart(2, '0')}-` : filter() === 'year' ? `${y}-` : '';
    return diaries.list().filter((d) => d.date.startsWith(prefix));
  });
  // side by side when there is room for both (the menu column takes 240)
  const wide = createMemo(() => windowInfo().width >= 992);

  const calendar = () => (
    <View style={{ padding: 12, borderRadius: 14, backgroundColor: col('bgElevated') }}>
      <Calendar value={selected} onChange={press} marked={(d) => dates().has(dateKey(d))} onMonthChange={(y, m) => setShown({ y, m })} testID='diary-calendar' />
    </View>
  );
  const entries = () => (
    <View style={{ gap: 12 }}>
      <Show
        when={() => diaries.list().length > 0}
        fallback={
          <Show when={() => sync.status() === 'ready'}>
            <View testID='diary-empty'>
              <EmptyView icon={icons.calendar} title={tr('diary.empty', 'No diary entries yet')} action={tr('diary.writeToday', "Write today's entry")} onAction={writeToday} />
            </View>
          </Show>
        }
      >
        <SegmentedControl<Filter>
          options={[
            { label: tr('diary.thisMonth', 'This month'), value: 'month' },
            { label: tr('diary.thisYear', 'This year'), value: 'year' },
            { label: tr('diary.all', 'All'), value: 'all' },
          ]}
          value={filter} onChange={setFilter} testID='diary-filter'
        />
        <For
          each={visible}
          fallback={
            <View testID='diary-none'>
              <EmptyView icon={icons.calendar} title={() => (filter() === 'month' ? t('diary.noneMonth', 'Nothing written in this month') : t('diary.noneYear', 'Nothing written in this year'))} />
            </View>
          }
        >
          {(entry) => <DiaryRow entry={entry} />}
        </For>
      </Show>
    </View>
  );

  return (
    <View testID='page-diary' style={{ flex: 1, backgroundColor: col('bgSecondary') }}>
      <Header
        title={tr('nav.diary', 'Diary')} left={<MenuButton />}
        right={<IconButton name={icons.search} color={col('headerText')} onPress={() => router.push('/diary-search')} testID='diary-search' />}
      />
      <SyncBar />
      {() =>
        wide() ? (
          <View style={{ flex: 1, flexDirection: 'row', gap: 16, width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: 16 }}>
            <View style={{ width: 340, paddingTop: 16 }}>{calendar()}</View>
            <ScrollView testID='diary-list' style={{ flex: 1 }}>
              {/* space: the last one can be scrolled above the button */}
              <View style={{ paddingTop: 16, paddingBottom: 96 }}>{entries()}</View>
            </ScrollView>
          </View>
        ) : (
          <ScrollView testID='diary-list' style={{ flex: 1 }}>
            <View style={{ gap: 16, width: '100%', maxWidth: 760, alignSelf: 'center', padding: 12, paddingBottom: 96 }}>
              {calendar()}
              {entries()}
            </View>
          </ScrollView>
        )
      }
      <Fab icon={icons.plus} onPress={writeToday} testID='diary-add' />
    </View>
  );
};
