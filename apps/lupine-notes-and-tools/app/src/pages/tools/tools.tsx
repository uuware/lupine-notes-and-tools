import { Child, Show, Text, View } from 'lupine.native.core';
import { ActionSheet, Checkbox, col, EmptyView, Fab, Header, Icon, router, SortList, Swipeable, t, theme, tr } from 'lupine.native.components';
import * as icons from 'lupine.core/icons';
import { habitStreak, todayKey, ToolItem, ToolType } from '../../data/models';
import { sync, tools } from '../../data/store';
import { MenuButton } from '../../shell/menu';
import { SyncBar } from '../../shell/sync-bar';
import { animationName, clockText, confirmDelete, daysOf, daysWhen, KINDS, kindColor, kindIcon, kindName, setStartOnOpen, toggleDate } from './common';

/** the height of a row: SortList needs one height */
const ROW = 84;

/** asks for the kind, then a new tool of it */
export const newTool = async () => {
  const kind = await ActionSheet.select({ title: t('tools.chooseKind', 'Add a tool'), options: KINDS.map((k) => ({ label: kindName(k), value: k, icon: kindIcon(k) })) });
  if (kind) router.push('/tool-edit', { type: kind });
};

const KindIcon = (p: { kind: ToolType }) => (
  <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: kindColor(p.kind) }}>
    <Icon name={kindIcon(p.kind)} size={19} color='#ffffff' />
  </View>
);

/** the right side of days that matter: the number of days */
const DaysCount = (p: { item: ToolItem }) => {
  const n = daysOf(p.item);
  const color = n === 0 ? '#43a047' : n < 0 ? col('textTertiary') : n <= 3 ? '#fb8c00' : col('primary');
  return (
    <View style={{ alignItems: 'flex-end', minWidth: 56, paddingRight: 4 }}>
      {n === 0 ? (
        <Text testID={`tool-days-${p.item.id}`} style={{ fontSize: 18, fontWeight: '700', color }}>{() => t('tools.today', 'Today')}</Text>
      ) : (
        [
          <Text testID={`tool-days-${p.item.id}`} style={{ fontSize: 24, fontWeight: '700', color }}>{String(Math.abs(n))}</Text>,
          <Text style={{ fontSize: 12, color: col('textSecondary') }}>{() => (n > 0 ? t('tools.daysLeft', 'days left') : t('tools.daysPassed', 'days ago'))}</Text>,
        ]
      )}
    </View>
  );
};

/** the line under the title, by kind */
const subtitle = (item: ToolItem) => {
  if (item.type === 'days_matter') return daysWhen(item);
  if (item.type === 'habit') {
    const streak = habitStreak(item.habit?.checkInDates);
    return t('tools.streakDays', '{n}-day streak', { n: streak });
  }
  if (item.type === 'todo') return item.todo?.description || '';
  const f = item.focus;
  const minutes = f?.durationMinutes || 25;
  const left = f?.remainingSeconds && f.remainingSeconds < minutes * 60 ? ` · ${t('tools.left', '{time} left', { time: clockText(f.remainingSeconds) })}` : '';
  return `${t('tools.minutes', '{n} min', { n: minutes })} · ${animationName(f?.animationTheme)}${left}`;
};

/** A tool: tap it to open it, push it to the left to edit or delete it, drag it by its handle to move it. */
const ToolRow = (p: { item: ToolItem; handle: Child }) => {
  const { item } = p;
  const done = item.type === 'todo' && !!item.todo?.isCompleted;
  const checked = item.type === 'habit' && !!item.habit?.checkInDates?.includes(todayKey());
  return (
    <View style={{ height: ROW, paddingHorizontal: 12, paddingTop: 10 }}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 12, overflow: 'hidden', backgroundColor: col('bgElevated'), borderWidth: 1, borderColor: () => theme().c[theme().mode === 'dark' ? 'bgElevated' : 'separator'] }}>
        <View style={{ width: 6, alignSelf: 'stretch', backgroundColor: item.color || 'transparent' }} />
        {item.type === 'todo' && (
          <View style={{ paddingLeft: 10 }}>
            <Checkbox value={done} onChange={(v) => void tools.save({ id: item.id, todo: { description: item.todo?.description || '', isCompleted: v } })} testID={`tool-todo-${item.id}`} />
          </View>
        )}
        <View style={{ flex: 1, alignSelf: 'stretch' }}>
          <Swipeable
            testID={`tool-${item.id}`} onPress={() => router.push(`/tool/${item.id}`)}
            right={[
              { label: tr('tools.edit', 'Edit'), icon: icons.pencil, color: '#1677ff', onPress: () => router.push('/tool-edit', { id: item.id }), testID: `tool-edit-${item.id}` },
              { label: tr('ln.delete', 'Delete'), icon: icons.trash, color: '#e5383b', onPress: () => void confirmDelete(item), testID: `tool-delete-${item.id}` },
            ]}
          >
            <View style={{ height: ROW - 12, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 10, paddingRight: 8, backgroundColor: col('bgElevated') }}>
              {item.type !== 'todo' && <KindIcon kind={item.type} />}
              <View style={{ flex: 1, gap: 4, opacity: done ? 0.5 : 1 }}>
                <Text numberOfLines={1} testID={`tool-title-${item.id}`} style={{ fontSize: 16, fontWeight: '600', color: col('text'), textDecorationLine: done ? 'line-through' : 'none' }}>{item.title}</Text>
                <Text
                  numberOfLines={1} testID={`tool-sub-${item.id}`}
                  style={{ fontSize: 13, color: item.type === 'habit' ? (checked ? '#43a047' : col('textSecondary')) : col('textSecondary') }}
                >
                  {() => subtitle(item)}
                </Text>
              </View>
              {item.type === 'days_matter' && <DaysCount item={item} />}
            </View>
          </Swipeable>
        </View>
        {item.type === 'habit' && (
          <View
            testID={`tool-checkin-${item.id}`} onPress={() => void toggleDate(item, todayKey())}
            style={{ width: 38, height: 38, borderRadius: 19, marginLeft: 4, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: kindColor('habit'), backgroundColor: checked ? kindColor('habit') : 'transparent' }}
          >
            <Icon name={icons.check} size={20} color={checked ? '#ffffff' : kindColor('habit')} />
          </View>
        )}
        {item.type === 'focus' && (
          <View
            testID={`tool-start-${item.id}`}
            onPress={() => {
              setStartOnOpen(item.id);
              router.push(`/tool/${item.id}`);
            }}
            style={{ width: 38, height: 38, borderRadius: 19, marginLeft: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: kindColor('focus') }}
          >
            <Icon name={icons.play} size={18} color='#ffffff' />
          </View>
        )}
        {p.handle}
      </View>
    </View>
  );
};

/** The tools tab: days that matter, habits, to-dos and focus timers, in the user's order. */
export const Tools = () => (
  <View testID='page-tools' style={{ flex: 1, backgroundColor: col('bgSecondary') }}>
    <Header title={tr('nav.tools', 'Tools')} left={<MenuButton />} />
    <SyncBar />
    <Show
      when={() => tools.list().length > 0}
      fallback={
        <Show when={() => sync.status() === 'ready'}>
          <View testID='tools-empty' style={{ flex: 1, justifyContent: 'center' }}>
            <EmptyView icon={icons.grid} title={tr('tools.empty', 'No tools yet')} action={tr('tools.new', 'New tool')} onAction={() => void newTool()} />
          </View>
        </Show>
      }
    >
      <View style={{ flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        {/* space: the last one can be scrolled above the button */}
        <SortList items={tools.list} onChange={tools.reorder} itemHeight={ROW} space={96} style={{ flex: 1 }} testID='tools-list'>
          {(item, handle) => <ToolRow item={item} handle={handle} />}
        </SortList>
      </View>
    </Show>
    <Fab icon={icons.plus} onPress={() => void newTool()} testID='tool-add' />
  </View>
);
