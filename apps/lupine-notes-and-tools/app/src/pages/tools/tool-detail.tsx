import { createSignal, Show, Text, untrack, View } from 'lupine.native.core';
import { Button, Checkbox, col, EmptyView, formatDate, IconButton, MessageBox, router, Screen, t, theme, Toast, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { dateKey, habitStreak, todayKey, ToolItem } from '../../data/models';
import { tools } from '../../data/store';
import { confirmDelete, cycleName, daysOf, daysText, kindColor, kindName, nextOf, toggleDate } from './common';
import { FocusTimer } from './focus-timer';

const Title = (p: { item: () => ToolItem }) => (
  <Text testID='tool-detail-title' selectable style={{ fontSize: 24, fontWeight: '700', color: col('text'), textAlign: 'center' }}>{() => p.item().title}</Text>
);

/** a label and a value in a box */
const Stat = (p: { label: string; value: () => string; testID?: string }) => (
  <View style={{ flex: 1, alignItems: 'center', gap: 4, padding: 14, borderRadius: 12, backgroundColor: col('bgElevated') }}>
    <Text testID={p.testID} style={{ fontSize: 28, fontWeight: '700', color: col('text') }}>{p.value}</Text>
    <Text style={{ fontSize: 13, color: col('textSecondary') }}>{p.label}</Text>
  </View>
);

/** a line of a box: label on the left, value on the right */
const Line2 = (p: { label: string; value: () => string; testID?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 16, gap: 12 }}>
    <Text style={{ flex: 1, fontSize: 16, color: col('textSecondary') }}>{p.label}</Text>
    <Text testID={p.testID} style={{ fontSize: 16, color: col('text') }}>{p.value}</Text>
  </View>
);

const Box = (p: { children?: any }) => <View style={{ alignSelf: 'stretch', borderRadius: 12, overflow: 'hidden', backgroundColor: col('bgElevated') }}>{p.children}</View>;

/** days that matter: the days to the date, big */
const DaysMatter = (p: { item: () => ToolItem }) => {
  const n = () => daysOf(p.item());
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <Title item={p.item} />
      <View style={{ alignItems: 'center', paddingVertical: 18, gap: 4 }}>
        <Text testID='days-count' style={{ fontSize: 88, fontWeight: '700', color: () => (n() === 0 ? '#43a047' : n() < 0 ? theme().c.textTertiary : p.item().color || theme().c.primary) }}>
          {() => (n() === 0 ? t('tools.today', 'Today') : String(Math.abs(n())))}
        </Text>
        <Text testID='days-text' style={{ fontSize: 17, color: col('textSecondary') }}>
          {() => (n() === 0 ? t('tools.isToday', 'It is today') : n() > 0 ? t('tools.daysLeftLong', 'days left') : t('tools.daysPassedLong', 'days have passed'))}
        </Text>
      </View>
      <Box>
        <Line2 label={t('tools.date', 'Date')} value={() => formatDate(nextOf(p.item()))} testID='days-date' />
        <View style={{ height: 1, marginLeft: 16, backgroundColor: col('separator') }} />
        <Line2 label={t('tools.repeat', 'Repeats')} value={() => cycleName(p.item().daysMatter?.cycle)} testID='days-cycle' />
        <View style={{ height: 1, marginLeft: 16, backgroundColor: col('separator') }} />
        <Line2 label={t('tools.when', 'When')} value={() => daysText(n())} />
      </Box>
    </View>
  );
};

/** a habit: the streak, the check-ins, a month where each day can be checked */
const Habit = (p: { item: () => ToolItem }) => {
  const dates = () => p.item().habit?.checkInDates || [];
  const today = todayKey();
  const [month, setMonth] = createSignal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const move = (by: number) => setMonth(new Date(month().getFullYear(), month().getMonth() + by, 1));
  const color = () => p.item().color || kindColor('habit');
  const weeks = () => {
    const first = month();
    const before = first.getDay();
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells: (Date | null)[] = [...Array(before).fill(null), ...Array.from({ length: days }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1))];
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  };
  const clearAll = async () => {
    if (!(await MessageBox.confirm({ title: p.item().title, message: t('tools.confirmClear', 'Clear all check-ins of this habit?'), okText: t('tools.clear', 'Clear all'), destructive: true }))) return;
    await tools.save({ id: p.item().id, habit: { checkInDates: [] } });
    Toast.info(t('tools.cleared', 'Check-ins cleared'));
  };
  const checkedToday = () => dates().includes(today);
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <Title item={p.item} />
      <View style={{ flexDirection: 'row', gap: 12, alignSelf: 'stretch' }}>
        <Stat label={t('tools.streak', 'Days in a row')} value={() => String(habitStreak(dates()))} testID='habit-streak' />
        <Stat label={t('tools.total', 'Check-ins')} value={() => String(dates().length)} testID='habit-total' />
      </View>
      <Button
        kind='primary' size='large' block icon={icons.check} testID='habit-today'
        selected={checkedToday} title={() => (checkedToday() ? t('tools.checkedToday', 'Checked in today') : t('tools.checkIn', 'Check in today'))}
        onPress={() => void toggleDate(p.item(), today)}
      />
      <View style={{ alignSelf: 'stretch', padding: 12, borderRadius: 12, backgroundColor: col('bgElevated'), gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton name={icons.chevronLeft} size={20} onPress={() => move(-1)} testID='habit-previous' />
          <Text testID='habit-month' style={{ fontSize: 16, fontWeight: '600', color: col('text') }}>
            {() => t('ln.monthOf', '{month} {y}', { y: month().getFullYear(), month: t('ln.months', 'January,February,March,April,May,June,July,August,September,October,November,December').split(',')[month().getMonth()] })}
          </Text>
          <IconButton name={icons.chevronRight} size={20} onPress={() => move(1)} testID='habit-next' />
        </View>
        <View style={{ flexDirection: 'row', height: 24, alignItems: 'center' }}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <Text style={{ flex: 1, textAlign: 'center', fontSize: 12, color: col('textTertiary') }}>{() => t('ln.weekdays', 'S,M,T,W,T,F,S').split(',')[i]}</Text>)}
        </View>
        {() =>
          weeks().map((week) => (
            <View style={{ flexDirection: 'row' }}>
              {week.map((d) => {
                if (!d) return <View style={{ flex: 1, height: 44 }} />;
                const key = dateKey(d);
                const future = key > today;
                const on = () => dates().includes(key);
                return (
                  <View
                    testID={`habit-day-${d.getDate()}`} feedback={false} onPress={() => !future && void toggleDate(p.item(), key)}
                    style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <View
                      style={{
                        width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: key === today ? 2 : 0,
                        borderColor: color, backgroundColor: () => (on() ? color() : 'transparent'),
                      }}
                    >
                      <Text style={{ fontSize: 15, fontWeight: () => (on() ? '700' : '400'), color: () => (on() ? '#ffffff' : theme().c[future ? 'textDisabled' : 'text']) }}>{String(d.getDate())}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ))
        }
        <Text style={{ fontSize: 12, color: col('textTertiary'), textAlign: 'center', paddingTop: 4 }}>{() => t('tools.tapDay', 'Tap a day to check it in or out')}</Text>
      </View>
      <Button kind='ghost' icon={icons.trash} title={tr('tools.clear', 'Clear all')} onPress={() => void clearAll()} disabled={() => dates().length === 0} testID='habit-clear' />
    </View>
  );
};

/** a to-do: its text, and done or not */
const Todo = (p: { item: () => ToolItem }) => {
  const done = () => !!p.item().todo?.isCompleted;
  return (
    <View style={{ gap: 16 }}>
      <Text testID='tool-detail-title' selectable style={{ fontSize: 24, fontWeight: '700', color: col('text'), textDecorationLine: () => (done() ? 'line-through' : 'none') }}>{() => p.item().title}</Text>
      <Text testID='todo-description' selectable style={{ fontSize: 16, lineHeight: 26, color: () => theme().c[p.item().todo?.description ? 'text' : 'textTertiary'] }}>
        {() => p.item().todo?.description || t('tools.noDescription', 'No description')}
      </Text>
      <View style={{ padding: 12, borderRadius: 12, backgroundColor: col('bgElevated'), flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Checkbox value={done} onChange={(v) => void tools.save({ id: p.item().id, todo: { description: p.item().todo?.description || '', isCompleted: v } })} label={tr('tools.done', 'Done')} testID='todo-done' />
        </View>
        <Text testID='todo-status' style={{ fontSize: 14, color: () => (done() ? '#43a047' : theme().c.textSecondary) }}>{() => (done() ? t('tools.completed', 'Completed') : t('tools.pending', 'Pending'))}</Text>
      </View>
    </View>
  );
};

/** One tool (/tool/123): by its kind; buttons to edit and delete it. */
export const ToolDetail = (p: { id: string }) => {
  const item = () => tools.find(p.id);
  let pause = () => {};
  const remove = async () => {
    const it = item();
    if (it && (await confirmDelete(it))) router.back();
  };
  return (
    <Screen
      title={() => (item() ? kindName(item()!.type) : '')} onBack={() => void router.back()} padded grouped testID='page-tool-detail'
      right={
        <Show when={item}>
          <View style={{ flexDirection: 'row' }}>
            <IconButton name={icons.pencil} color={col('headerText')} onPress={() => (pause(), router.push('/tool-edit', { id: p.id }))} testID='tool-detail-edit' />
            <IconButton name={icons.trash} color={col('error')} onPress={() => void remove()} testID='tool-detail-delete' />
          </View>
        </Show>
      }
    >
      <Show when={item} fallback={<EmptyView icon={icons.search} title={tr('tools.missing', 'This tool is not there')} />}>
        {() => {
          const kind = untrack(item)!.type;
          const it = () => item() as ToolItem;
          return (
            <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center' }}>
              {kind === 'days_matter' ? <DaysMatter item={it} /> : kind === 'habit' ? <Habit item={it} /> : kind === 'todo' ? <Todo item={it} /> : <FocusTimer id={p.id} bindPause={(f) => (pause = f)} />}
            </View>
          );
        }}
      </Show>
    </Screen>
  );
};
